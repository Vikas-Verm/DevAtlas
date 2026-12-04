#define _GNU_SOURCE
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <inttypes.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/types.h>
#include <unistd.h>

typedef struct {
  int max_depth;
  int max_entries;
  size_t max_manifest_bytes;
  size_t max_total_manifest_bytes;
  int entries;
  size_t total_manifest_bytes;
  dev_t root_dev;
  ino_t root_ino;
} limits_t;

static void emit_error(const char *code) { printf("E\t%s\n", code); fflush(stdout); }

static int parse_nonnegative_int(const char *value, int *result) {
  char *end = NULL;
  errno = 0;
  long parsed = strtol(value, &end, 10);
  if (errno != 0 || end == value || *end != '\0' || parsed < 0 || parsed > INT_MAX) return -1;
  *result = (int)parsed;
  return 0;
}

static int unsafe_name(const char *name) {
  return name[0] == '\0' || strcmp(name, ".") == 0 || strcmp(name, "..") == 0 ||
         strchr(name, '\t') != NULL || strchr(name, '\n') != NULL;
}

static const char *extension_for(const char *name) {
  const char *dot = strrchr(name, '.');
  return dot ? dot : "";
}

static int is_manifest(const char *name) {
  return strcmp(name, "package.json") == 0 || strcmp(name, "pyproject.toml") == 0 ||
         strcmp(name, "requirements.txt") == 0;
}

static int is_source_file(const char *name) {
  const char *extension = extension_for(name);
  return strcmp(extension, ".js") == 0 || strcmp(extension, ".jsx") == 0 ||
         strcmp(extension, ".ts") == 0 || strcmp(extension, ".tsx") == 0;
}

static void test_hook(const char *name) {
  const char *base = getenv("DEVATLAS_SECURE_FS_TEST_HOOK");
  if (!base) return;
  char ready[PATH_MAX];
  char release[PATH_MAX];
  snprintf(ready, sizeof(ready), "%s.%s.ready", base, name);
  snprintf(release, sizeof(release), "%s.%s.release", base, name);
  int marker = open(ready, O_WRONLY | O_CREAT | O_TRUNC | O_CLOEXEC, 0600);
  if (marker >= 0) close(marker);
  for (int attempt = 0; attempt < 30000; attempt++) {
    if (access(release, F_OK) == 0) return;
    usleep(1000);
  }
}

static const char base64_table[] =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

static void emit_base64(const unsigned char *data, size_t length) {
  for (size_t i = 0; i < length; i += 3) {
    unsigned int value = data[i] << 16;
    if (i + 1 < length) value |= data[i + 1] << 8;
    if (i + 2 < length) value |= data[i + 2];
    putchar(base64_table[(value >> 18) & 63]);
    putchar(base64_table[(value >> 12) & 63]);
    putchar(i + 1 < length ? base64_table[(value >> 6) & 63] : '=');
    putchar(i + 2 < length ? base64_table[value & 63] : '=');
  }
}

static int read_manifest(
    int dirfd,
    const char *name,
    const char *relative,
    const struct stat *observed,
    limits_t *limits) {
  test_hook("before_manifest_open");
  int fd = openat(dirfd, name, O_RDONLY | O_CLOEXEC | O_NOFOLLOW);
  if (fd < 0) {
    if (errno == ELOOP) emit_error("SYMLINK_REJECTED");
    else emit_error("MANIFEST_OPEN_FAILED");
    return -1;
  }
  struct stat opened;
  if (fstat(fd, &opened) != 0 || !S_ISREG(opened.st_mode)) {
    close(fd);
    emit_error("NON_REGULAR_FILE_REJECTED");
    return -1;
  }
  if (opened.st_dev != observed->st_dev || opened.st_ino != observed->st_ino) {
    close(fd);
    emit_error("IDENTITY_CHANGED");
    return -1;
  }
  if (opened.st_nlink > 1) {
    close(fd);
    emit_error("HARD_LINK_REJECTED");
    return -1;
  }
  if (opened.st_size < 0 || (uintmax_t)opened.st_size > limits->max_manifest_bytes ||
      (uintmax_t)opened.st_size > limits->max_total_manifest_bytes - limits->total_manifest_bytes) {
    close(fd);
    emit_error("MANIFEST_SIZE");
    return -1;
  }
  size_t capacity = limits->max_manifest_bytes + 1;
  unsigned char *buffer = (unsigned char *)malloc(capacity);
  if (!buffer) {
    close(fd);
    emit_error("ALLOCATION_FAILED");
    return -1;
  }
  size_t bytes = 0;
  while (bytes < capacity) {
    ssize_t read_count = read(fd, buffer + bytes, capacity - bytes);
    if (read_count < 0) {
      int saved_errno = errno;
      free(buffer);
      close(fd);
      errno = saved_errno;
      emit_error("MANIFEST_READ_FAILED");
      return -1;
    }
    if (read_count == 0) break;
    bytes += (size_t)read_count;
  }
  close(fd);
  if (bytes > limits->max_manifest_bytes ||
      bytes > limits->max_total_manifest_bytes - limits->total_manifest_bytes) {
    free(buffer);
    emit_error("MANIFEST_SIZE");
    return -1;
  }
  limits->total_manifest_bytes += bytes;
  printf("M\t%s\t", relative);
  emit_base64(buffer, bytes);
  putchar('\n');
  fflush(stdout);
  free(buffer);
  return 0;
}

static int read_source(int rootfd, const char *relative, size_t max_bytes, dev_t root_dev) {
  if (!relative || relative[0] == '/' || relative[0] == '\0' || strlen(relative) >= PATH_MAX ||
      !is_source_file(relative)) {
    emit_error("SOURCE_ENTRY_REJECTED");
    return -1;
  }
  char copy[PATH_MAX];
  snprintf(copy, sizeof(copy), "%s", relative);
  char *save = NULL;
  char *component = strtok_r(copy, "/", &save);
  if (!component || unsafe_name(component)) {
    emit_error("SOURCE_ENTRY_REJECTED");
    return -1;
  }
  int currentfd = dup(rootfd);
  if (currentfd < 0) {
    emit_error("SOURCE_OPEN_FAILED");
    return -1;
  }
  char *next = NULL;
  while ((next = strtok_r(NULL, "/", &save)) != NULL) {
    if (unsafe_name(next)) {
      close(currentfd);
      emit_error("SOURCE_ENTRY_REJECTED");
      return -1;
    }
    int childfd = openat(currentfd, component, O_RDONLY | O_DIRECTORY | O_CLOEXEC | O_NOFOLLOW);
    if (childfd < 0) {
      close(currentfd);
      emit_error(errno == ELOOP ? "SYMLINK_REJECTED" : "SOURCE_OPEN_FAILED");
      return -1;
    }
    struct stat directory;
    if (fstat(childfd, &directory) != 0 || !S_ISDIR(directory.st_mode) ||
        directory.st_dev != root_dev) {
      close(childfd);
      close(currentfd);
      emit_error("SOURCE_IDENTITY_CHANGED");
      return -1;
    }
    close(currentfd);
    currentfd = childfd;
    component = next;
  }
  int fd = openat(currentfd, component, O_RDONLY | O_CLOEXEC | O_NOFOLLOW);
  if (fd < 0) {
    close(currentfd);
    emit_error(errno == ELOOP ? "SYMLINK_REJECTED" : "SOURCE_OPEN_FAILED");
    return -1;
  }
  struct stat opened;
  if (fstat(fd, &opened) != 0 || !S_ISREG(opened.st_mode) || opened.st_dev != root_dev) {
    close(fd);
    close(currentfd);
    emit_error("SOURCE_FILE_REJECTED");
    return -1;
  }
  if (opened.st_nlink > 1) {
    close(fd);
    close(currentfd);
    emit_error("HARD_LINK_REJECTED");
    return -1;
  }
  unsigned char *buffer = (unsigned char *)malloc(max_bytes + 1);
  if (!buffer) {
    close(fd);
    close(currentfd);
    emit_error("ALLOCATION_FAILED");
    return -1;
  }
  size_t bytes = 0;
  while (bytes <= max_bytes) {
    ssize_t read_count = read(fd, buffer + bytes, max_bytes + 1 - bytes);
    if (read_count < 0) {
      free(buffer);
      close(fd);
      close(currentfd);
      emit_error("SOURCE_READ_FAILED");
      return -1;
    }
    if (read_count == 0) break;
    bytes += (size_t)read_count;
  }
  close(fd);
  close(currentfd);
  if (bytes > max_bytes) {
    free(buffer);
    emit_error("SOURCE_SIZE");
    return -1;
  }
  printf("S\t%s\t%ju\t%ju\t%zu\t", relative, (uintmax_t)opened.st_dev,
         (uintmax_t)opened.st_ino, bytes);
  emit_base64(buffer, bytes);
  putchar('\n');
  fflush(stdout);
  free(buffer);
  return 0;
}

static int walk_directory(int dirfd, const char *relative, int depth, limits_t *limits) {
  if (depth > limits->max_depth) {
    printf("L\tMAX_DEPTH\n");
    return 1;
  }
  int scanfd = dup(dirfd);
  if (scanfd < 0) {
    emit_error("DIRECTORY_DUP_FAILED");
    return -1;
  }
  DIR *directory = fdopendir(scanfd);
  if (!directory) {
    close(scanfd);
    emit_error("DIRECTORY_OPEN_FAILED");
    return -1;
  }
  struct dirent *entry;
  while ((entry = readdir(directory)) != NULL) {
    if (strcmp(entry->d_name, ".") == 0 || strcmp(entry->d_name, "..") == 0) continue;
    if (unsafe_name(entry->d_name)) {
      emit_error("UNSUPPORTED_FILENAME");
      closedir(directory);
      return -1;
    }
    if (limits->entries >= limits->max_entries) {
      printf("L\tMAX_ENTRIES\n");
      closedir(directory);
      return 1;
    }
    if (strcmp(entry->d_name, ".git") == 0) {
      printf("G\t%s%s\n", relative, relative[0] ? "/.git" : ".git");
      fflush(stdout);
      continue;
    }
    if (strcmp(entry->d_name, "node_modules") == 0 || strcmp(entry->d_name, "dist") == 0 ||
        strcmp(entry->d_name, "build") == 0 || strcmp(entry->d_name, "coverage") == 0 ||
        strcmp(entry->d_name, ".next") == 0 || strcmp(entry->d_name, ".nuxt") == 0 ||
        strcmp(entry->d_name, ".cache") == 0 || strcmp(entry->d_name, ".vite") == 0 ||
        strcmp(entry->d_name, "__pycache__") == 0)
      continue;
    if (strcmp(entry->d_name, ".DS_Store") == 0 || strcmp(entry->d_name, ".env") == 0 ||
        strncmp(entry->d_name, ".env.", 5) == 0 ||
        strstr(entry->d_name, ".pem") != NULL || strstr(entry->d_name, ".key") != NULL)
      continue;

    struct stat observed;
    if (fstatat(dirfd, entry->d_name, &observed, AT_SYMLINK_NOFOLLOW) != 0) {
      emit_error("IDENTITY_UNAVAILABLE");
      closedir(directory);
      return -1;
    }
    if (S_ISLNK(observed.st_mode)) continue;
    if (observed.st_dev != limits->root_dev) {
      emit_error("MOUNT_REJECTED");
      closedir(directory);
      return -1;
    }
    char child_relative[PATH_MAX];
    int path_length = relative[0]
                          ? snprintf(child_relative, sizeof(child_relative), "%s/%s", relative,
                                     entry->d_name)
                          : snprintf(child_relative, sizeof(child_relative), "%s", entry->d_name);
    if (path_length < 0 || (size_t)path_length >= sizeof(child_relative)) {
      emit_error("PATH_TOO_LONG");
      closedir(directory);
      return -1;
    }

    if (S_ISDIR(observed.st_mode)) {
      test_hook("before_directory_open");
      int childfd = openat(dirfd, entry->d_name, O_RDONLY | O_DIRECTORY | O_CLOEXEC | O_NOFOLLOW);
      if (childfd < 0) {
        if (errno == ELOOP) emit_error("SYMLINK_REJECTED");
        else emit_error("DIRECTORY_OPEN_FAILED");
        closedir(directory);
        return -1;
      }
      struct stat opened;
      if (fstat(childfd, &opened) != 0 || !S_ISDIR(opened.st_mode) || opened.st_dev != observed.st_dev ||
          opened.st_ino != observed.st_ino) {
        close(childfd);
        emit_error("IDENTITY_CHANGED");
        closedir(directory);
        return -1;
      }
      limits->entries++;
      printf("D\t%s\t%ju\t%ju\n", child_relative, (uintmax_t)opened.st_dev,
             (uintmax_t)opened.st_ino);
      fflush(stdout);
      int status = walk_directory(childfd, child_relative, depth + 1, limits);
      close(childfd);
      if (status < 0) {
        closedir(directory);
        return status;
      }
      continue;
    }
    if (!S_ISREG(observed.st_mode)) {
      emit_error("SPECIAL_FILE_REJECTED");
      closedir(directory);
      return -1;
    }
    limits->entries++;
    printf("F\t%s\t%s\t%ju\t%ju\n", child_relative, extension_for(entry->d_name),
           (uintmax_t)observed.st_dev, (uintmax_t)observed.st_ino);
    fflush(stdout);
    if (is_manifest(entry->d_name) &&
        read_manifest(dirfd, entry->d_name, child_relative, &observed, limits) != 0) {
      closedir(directory);
      return -1;
    }
  }
  closedir(directory);
  return 0;
}

int main(int argc, char **argv) {
  if (argc == 5 && strcmp(argv[1], "--source") == 0) {
    size_t max_bytes = (size_t)strtoull(argv[4], NULL, 10);
    if (max_bytes == 0 || max_bytes > 128 * 1024) {
      emit_error("INVALID_SOURCE_LIMIT");
      return 2;
    }
    int rootfd = open(argv[2], O_RDONLY | O_DIRECTORY | O_CLOEXEC | O_NOFOLLOW);
    if (rootfd < 0) {
      emit_error(errno == ELOOP ? "SYMLINK_REJECTED" : "ROOT_OPEN_FAILED");
      return 1;
    }
    struct stat root;
    if (fstat(rootfd, &root) != 0 || !S_ISDIR(root.st_mode)) {
      close(rootfd);
      emit_error("ROOT_IDENTITY_CHANGED");
      return 1;
    }
    int status = read_source(rootfd, argv[3], max_bytes, root.st_dev);
    close(rootfd);
    return status < 0 ? 1 : 0;
  }
  if (argc != 6) {
    emit_error("INVALID_ARGUMENTS");
    return 2;
  }
  limits_t limits = {0};
  if (parse_nonnegative_int(argv[2], &limits.max_depth) != 0 ||
      parse_nonnegative_int(argv[3], &limits.max_entries) != 0) {
    emit_error("INVALID_ARGUMENTS");
    return 2;
  }
  limits.max_manifest_bytes = (size_t)strtoull(argv[4], NULL, 10);
  limits.max_total_manifest_bytes = (size_t)strtoull(argv[5], NULL, 10);
  if (limits.max_depth > 12 || limits.max_entries <= 0 || limits.max_manifest_bytes == 0 ||
      limits.max_total_manifest_bytes == 0) {
    emit_error("INVALID_ARGUMENTS");
    return 2;
  }
  int rootfd = open(argv[1], O_RDONLY | O_DIRECTORY | O_CLOEXEC | O_NOFOLLOW);
  if (rootfd < 0) {
    emit_error(errno == ELOOP ? "SYMLINK_REJECTED" : "ROOT_OPEN_FAILED");
    return 1;
  }
  struct stat root;
  if (fstat(rootfd, &root) != 0 || !S_ISDIR(root.st_mode)) {
    close(rootfd);
    emit_error("ROOT_IDENTITY_CHANGED");
    return 1;
  }
  limits.root_dev = root.st_dev;
  limits.root_ino = root.st_ino;
  printf("R\t%ju\t%ju\n", (uintmax_t)root.st_dev, (uintmax_t)root.st_ino);
  fflush(stdout);
  int status = walk_directory(rootfd, "", 0, &limits);
  close(rootfd);
  if (status < 0) return 1;
  if (status == 0) printf("DONE\n");
  fflush(stdout);
  return status == 1 ? 0 : 0;
}
