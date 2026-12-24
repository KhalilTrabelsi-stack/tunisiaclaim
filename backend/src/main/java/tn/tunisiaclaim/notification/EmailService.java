package tn.tunisiaclaim.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * E-mails de notification (best-effort) : un échec SMTP ne doit jamais
 * faire échouer l'action métier (commentaire, réponse, modération…).
 * En dev, viser MailHog (localhost:1025) via le docker-compose Étape 9.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${tunisiaclaim.mail-from:no-reply@tunisiaclaim.tn}")
    private String from;

    @Value("${tunisiaclaim.frontend-url:http://localhost:4200}")
    private String frontendUrl;

    public EmailService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    @Async
    public void sendNotification(String toEmail, NotificationType type, String message) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null || toEmail == null || toEmail.isBlank()) return;
        try {
            SimpleMailMessage mail = new SimpleMailMessage();
            mail.setFrom(from);
            mail.setTo(toEmail);
            mail.setSubject("[TunisiaClaim] " + subjectFor(type));
            mail.setText(message + "\n\n— TunisiaClaim\n" + frontendUrl);
            sender.send(mail);
        } catch (RuntimeException e) {
            log.warn("E-mail de notification non envoyé à {} : {}", toEmail, e.getMessage());
        }
    }

    private String subjectFor(NotificationType type) {
        return switch (type) {
            case REPONSE_OFFICIELLE -> "Réponse officielle à ta réclamation";
            case NOUVEAU_COMMENTAIRE -> "Nouveau commentaire sur ta réclamation";
            case CONFIRMATION_RECUE -> "Quelqu'un confirme ta réclamation";
            case COMPLAINT_MODEREE -> "Ta réclamation a été modérée";
            case VENDEUR_SUIVI_ACTIF -> "Activité sur un vendeur que tu suis";
            case BADGE_VERIFIE -> "Badge Vérifié : décision de l'administration";
        };
    }
}
