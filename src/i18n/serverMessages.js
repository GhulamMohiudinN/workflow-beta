/**
 * French for the messages the server sends back (errors and confirmations).
 *
 * The server answers in English. Rather than translate in two places, the API
 * layer passes each message through here; a message not listed stays English.
 * Add a line here whenever a screen is translated and its server messages
 * show up in English.
 */

const FR = {
  // sign-in, accounts
  "Email or password is incorrect": "E-mail ou mot de passe incorrect",
  "Please verify your email before sign in.": "Veuillez confirmer votre e-mail avant de vous connecter.",
  "Too many attempts. Please wait a few minutes and try again.": "Trop de tentatives. Patientez quelques minutes puis réessayez.",
  "Email already taken": "Cette adresse e-mail est déjà utilisée",
  "An account with this email already exists. Please sign in.": "Un compte existe déjà avec cet e-mail. Veuillez vous connecter.",
  "An account with this email already exists. Please sign in instead.": "Un compte existe déjà avec cet e-mail. Veuillez plutôt vous connecter.",
  "This email is already verified. Please sign in to finish setting up your workspace.": "Cet e-mail est déjà confirmé. Connectez-vous pour terminer la configuration de votre espace.",
  "Invalid or expired verification token": "Lien de confirmation invalide ou expiré",
  "Invalid or expired reset token": "Lien de réinitialisation invalide ou expiré",
  "Invalid or expired invitation token": "Invitation invalide ou expirée",
  "User not found": "Utilisateur introuvable",
  "Incorrect old password": "L'ancien mot de passe est incorrect",
  "This account no longer exists": "Ce compte n'existe plus",
  "This workspace has been deleted": "Cet espace de travail a été supprimé",
  "You do not belong to a workspace": "Vous n'appartenez à aucun espace de travail",
  "Email verified successfully.": "E-mail confirmé.",
  "Password changed successfully.": "Mot de passe modifié.",
  "Password reset successful.": "Mot de passe réinitialisé.",
  "Reset password link sent to email.": "Le lien de réinitialisation a été envoyé par e-mail.",
  "Signup successful. Please verify your email to continue.": "Inscription réussie. Confirmez votre e-mail pour continuer.",
  "Login successful": "Connexion réussie",
  "Network Error": "Erreur réseau : vérifiez votre connexion",

  // form checks in the browser (formValidationScheme)
  "Invalid email format": "Format d'e-mail invalide",
  "Email is required": "L'e-mail est obligatoire",
  "Please enter your Password": "Veuillez saisir votre mot de passe",
  "Password is required": "Le mot de passe est obligatoire",
  "Password must be at least 8 characters": "Le mot de passe doit contenir au moins 8 caractères",
  "Password cannot exceed 20 characters": "Le mot de passe ne peut pas dépasser 20 caractères",
  "Password must contain at least 1 letter and 1 number": "Le mot de passe doit contenir au moins une lettre et un chiffre",
  "New Password is required": "Le nouveau mot de passe est obligatoire",
  "Passwords must match": "Les mots de passe doivent correspondre",
  "Confirm Password is required": "La confirmation du mot de passe est obligatoire",
  "Name is required": "Le nom est obligatoire",
  "Name must be at least 2 characters": "Le nom doit contenir au moins 2 caractères",
  "Name cannot exceed 50 characters": "Le nom ne peut pas dépasser 50 caractères",

  // budget management
  "Add a short message with your reply": "Ajoutez un court message à votre réponse",
  "Already verified": "Déjà vérifié",
  "Attach at least one document": "Joignez au moins un document",
  "Contact name is required": "Le nom du contact est obligatoire",
  "Currency must be a 3-letter code such as AUD, USD, EUR or XOF": "La devise doit être un code de 3 lettres, par exemple AUD, USD, EUR ou XOF",
  "Deadline is not a valid date": "La date limite n'est pas valide",
  "Enter a valid email address": "Saisissez une adresse e-mail valide",
  "Minimum amount cannot be more than the maximum amount": "Le montant minimum ne peut pas dépasser le montant maximum",
  "Nothing has been submitted yet": "Rien n'a encore été soumis",
  "One of the donors is not available": "Un des donateurs n'est pas disponible",
  "One of the donors is not eligible": "Un des donateurs n'est pas éligible",
  "One of the selected donors is no longer eligible. Change the donors before approving.": "Un des donateurs choisis n'est plus éligible. Changez les donateurs avant d'approuver.",
  "One of the selected donors is not available any more. Refresh the list and try again.": "Un des donateurs choisis n'est plus disponible. Actualisez la liste et réessayez.",
  "One of the selected donors is not available": "Un des donateurs choisis n'est pas disponible",
  "Organisation name is required": "Le nom de l'organisation est obligatoire",
  "Password must be at least 8 characters and include a letter and a number": "Le mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre",
  "Say what is missing, so they can fix it": "Indiquez ce qui manque, pour qu'ils puissent corriger",
  "Select at least one donor": "Choisissez au moins un donateur",
  "Select at least one potential donor": "Choisissez au moins un donateur potentiel",
  "The minimum fit must be between 0 and 100": "La correspondance minimale doit être entre 0 et 100",
  "This reply has already been handled": "Cette réponse a déjà été traitée",
  "This request has already been decided": "Une décision a déjà été prise pour cette demande",
  "Title is required": "Le titre est obligatoire",
  "Verify the company first: its KYC is not approved yet": "Vérifiez d'abord l'entreprise : son KYC n'est pas encore approuvé",
  "No workspace for this account": "Aucun espace de travail pour ce compte",
  "Your organisation must be verified before it can see requests": "Votre organisation doit être vérifiée avant de voir les demandes",
};

const FR_PATTERNS = [
  [/^Too many failed sign-in attempts\. Try again in (\d+) minute\(s\), or reset your password\.$/,
    (m) => `Trop de tentatives de connexion échouées. Réessayez dans ${m[1]} minute(s), ou réinitialisez votre mot de passe.`],
  [/^Select no more than (\d+) donors$/, (m) => `Choisissez au plus ${m[1]} donateurs`],
  [/^(Request|Donor|Donor profile|Company|Document|Reply) not found$/, (m) => `${{
    Request: "Demande", Donor: "Donateur", "Donor profile": "Profil donateur", Company: "Entreprise", Document: "Document", Reply: "Réponse",
  }[m[1]]} introuvable`],
];

export function translateServerMessage(message, lang) {
  if (lang !== "fr" || typeof message !== "string" || !message) return message;
  const exact = FR[message.trim()];
  if (exact) return exact;
  for (const [re, fn] of FR_PATTERNS) {
    const m = message.trim().match(re);
    if (m) return fn(m);
  }
  return message;
}
