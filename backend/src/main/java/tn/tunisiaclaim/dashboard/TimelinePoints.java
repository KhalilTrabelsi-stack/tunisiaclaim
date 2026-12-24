package tn.tunisiaclaim.dashboard;

import java.util.List;

final class TimelinePoints {

    private TimelinePoints() {
    }

    /** Convertit les lignes JPQL (date_trunc, count) en points {jour: "yyyy-MM-dd", nombre}. */
    static List<AdminOverviewResponse.TimelinePoint> fromRows(List<Object[]> rows) {
        return rows.stream().map(row -> {
            Object day = row[0];
            String jour = day == null ? "" : day.toString();
            if (jour.length() > 10) jour = jour.substring(0, 10);
            long nombre = row[1] instanceof Number n ? n.longValue() : 0L;
            return new AdminOverviewResponse.TimelinePoint(jour, nombre);
        }).toList();
    }
}
