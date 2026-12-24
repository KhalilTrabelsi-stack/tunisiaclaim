-- ============================================================
-- TunisiaClaim — V5 : données de référence catégories
-- (miroir UI des enums restaurant_category / product_category)
-- ============================================================

INSERT INTO categories (type, nom, libelle, icone, couleur, ordre) VALUES
    -- Module 1 : restaurants
    ('RESTAURANT', 'HYGIENE',            'Hygiène',               'sparkles',    '#E70013', 1),
    ('RESTAURANT', 'NOURRITURE_AVARIEE', 'Nourriture avariée',    'triangle-alert','#E70013', 2),
    ('RESTAURANT', 'SERVICE_LENT',       'Service lent',          'timer',       '#D97706', 3),
    ('RESTAURANT', 'PRIX_ABUSIF',        'Prix abusif',           'banknote',    '#B45309', 4),
    ('RESTAURANT', 'PERSONNEL_IMPOLI',   'Personnel impoli',      'message-circle','#7C3AED', 5),
    ('RESTAURANT', 'COMMANDE_ERRONEE',   'Commande erronée',      'clipboard-x', '#2563EB', 6),
    ('RESTAURANT', 'AUTRE',              'Autre',                 'ellipsis',    '#6B7280', 7),
    -- Module 2 : produits en ligne
    ('PRODUIT', 'PRODUIT_NON_RECU',              'Produit non reçu',              'package-x',    '#E70013', 1),
    ('PRODUIT', 'PRODUIT_DIFFERENT',             'Produit différent de la photo', 'replace',      '#DC2626', 2),
    ('PRODUIT', 'PRODUIT_DEFECTUEUX',            'Produit défectueux',            'wrench',       '#D97706', 3),
    ('PRODUIT', 'RETARD_LIVRAISON',              'Retard de livraison',           'truck',        '#B45309', 4),
    ('PRODUIT', 'ARNAQUE',                       'Arnaque / fraude',              'shield-alert', '#991B1B', 5),
    ('PRODUIT', 'FAUSSE_PUBLICITE',              'Fausse publicité',              'megaphone',    '#7C3AED', 6),
    ('PRODUIT', 'SERVICE_CLIENT_INEXISTANT',     'Service client inexistant',     'phone-off',    '#2563EB', 7),
    ('PRODUIT', 'REFUS_REMBOURSEMENT',           'Refus de remboursement',        'wallet',       '#9333EA', 8),
    ('PRODUIT', 'PRODUIT_CONTREFAIT',            'Produit contrefait',            'badge-x',      '#BE185D', 9),
    ('PRODUIT', 'AUTRE',                         'Autre',                         'ellipsis',     '#6B7280', 10)
ON CONFLICT (type, nom) DO NOTHING;
