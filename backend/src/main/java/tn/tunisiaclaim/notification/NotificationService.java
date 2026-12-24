package tn.tunisiaclaim.notification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.tunisiaclaim.complaint.Complaint;
import tn.tunisiaclaim.user.User;

@Service
public class NotificationService {

    private final NotificationRepository repository;
    private final EmailService emailService;

    public NotificationService(NotificationRepository repository, EmailService emailService) {
        this.repository = repository;
        this.emailService = emailService;
    }

    /** Crée une notification in-app + e-mail best-effort (checkpoint asynchrone, échec ignoré). */
    @Transactional
    public void notify(User recipient, NotificationType type, String message, Complaint complaint) {
        if (recipient == null) return;
        Notification n = new Notification();
        n.setUser(recipient);
        n.setType(type);
        n.setMessage(message);
        n.setComplaint(complaint);
        repository.save(n);
        emailService.sendNotification(recipient.getEmail(), type, message);
    }

    @Transactional(readOnly = true)
    public Page<NotificationResponse> myNotifications(User user, Pageable pageable) {
        return repository.findByUserIdOrderByCreatedAtDesc(user.getId(), pageable)
                .map(NotificationResponse::from);
    }

    @Transactional(readOnly = true)
    public long unreadCount(User user) {
        return repository.countByUserIdAndLueFalse(user.getId());
    }

    @Transactional
    public void markAllAsRead(User user) {
        repository.markAllAsRead(user.getId());
    }
}
