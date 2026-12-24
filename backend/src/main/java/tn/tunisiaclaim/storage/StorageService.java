package tn.tunisiaclaim.storage;

import org.springframework.web.multipart.MultipartFile;

/** Port stockage photos preuves (implémentation MinIO). */
public interface StorageService {

    /** Valide type/taille d'une photo preuve (JPG/PNG/WEBP, 5 Mo max). */
    void validateImage(MultipartFile file);

    /** Upload et retourne l'URL publique. Le bucket doit être lisible publiquement (principe TOUT EST PUBLIC). */
    String uploadComplaintPhoto(String complaintId, MultipartFile file);

    /** Suppression best-effort (checkpoint compensation / suppression réclamation). */
    void deleteByUrl(String publicUrl);
}
