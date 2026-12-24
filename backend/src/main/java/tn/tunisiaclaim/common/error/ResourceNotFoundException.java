package tn.tunisiaclaim.common.error;

/** Alias métier — convertie en 404 par GlobalExceptionHandler. */
public class ResourceNotFoundException extends BusinessException {
    public ResourceNotFoundException(String resource, Object id) {
        super(org.springframework.http.HttpStatus.NOT_FOUND, resource + " introuvable : " + id);
    }
}
