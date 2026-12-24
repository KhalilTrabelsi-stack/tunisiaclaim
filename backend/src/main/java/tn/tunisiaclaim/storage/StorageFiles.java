package tn.tunisiaclaim.storage;

import org.springframework.web.multipart.MultipartFile;
import tn.tunisiaclaim.common.error.BusinessException;

import java.util.Set;

/** Validation commune des photos preuves (MinIO local comme Supabase cloud). */
final class StorageFiles {

    static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    static final long MAX_SIZE = 5L * 1024 * 1024;

    private StorageFiles() {
    }

    static void validateImage(MultipartFile file) {
        if (file == null || file.isEmpty()) return;
        String type = file.getContentType();
        if (type == null || !ALLOWED_TYPES.contains(type.toLowerCase())) {
            throw BusinessException.badRequest("Photo invalide : formats acceptés JPG, PNG, WEBP");
        }
        if (file.getSize() > MAX_SIZE) {
            throw BusinessException.badRequest("Photo trop volumineuse : maximum 5 Mo");
        }
    }

    static String extensionOf(String filename, String contentType) {
        if (filename != null && filename.contains(".")) {
            String ext = filename.substring(filename.lastIndexOf('.')).toLowerCase();
            if (ext.matches("\\.(jpg|jpeg|png|webp)")) return ext;
        }
        return switch (contentType == null ? "" : contentType.toLowerCase()) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }
}
