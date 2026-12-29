/**
 * French for the messages the server sends back (errors and confirmations).
 *
 * The server answers in English. Rather than translate in two places, the API
 * layer passes each message through here; a message not listed stays English.
 * Add a line here whenever a screen is translated and its server messages
 * show up in English.
 */

const FR = {
  // IRIS obligations by location
  "Locations must be a list": "Les lieux doivent être une liste",
  "Choose no more than 10 countries": "Choisissez 10 pays au maximum",
  "Choose a country from the list": "Choisissez un pays dans la liste",
  "Each country can only be added once": "Chaque pays ne peut être ajouté qu'une fois",
  "Choose states from the list": "Choisissez des États dans la liste",
  "Applicability must be auto, include or exclude": "Valeur d'applicabilité invalide",
  // sign-in, accounts
  "Email or password is incorrect": "E-mail ou mot de passe incorrect",
  "Please verify your email before sign in.": "Veuillez confirmer votre e-mail avant de vous connecter.",
  "Too many attempts. Please wait a few minutes and try again.": "Trop de tentatives. Patientez quelques minutes puis réessayez.",
  "Email already taken": "Cette adresse e-mail est déjà utilisée",
  "An account with this email already exists.": "Un compte existe déjà avec cet e-mail.",
  "Invoice not found.": "Facture introuvable.",
  "Status must be sent or paid.": "Le statut doit être envoyée ou payée.",
  "Could not load the reports.": "Impossible de charger les rapports.",
  "Could not download the Excel file.": "Impossible de télécharger le fichier Excel.",
  "Could not update the invoice.": "Impossible de mettre à jour la facture.",
  "Your password was changed. Please sign in again.": "Votre mot de passe a été modifié. Veuillez vous reconnecter.",
  "Token expired or invalid": "Votre session a expiré. Veuillez vous reconnecter.",
  "An account with this email already exists. Please sign in.": "Un compte existe déjà avec cet e-mail. Veuillez vous connecter.",
  "An account with this email already exists. Please sign in instead.": "Un compte existe déjà avec cet e-mail. Veuillez plutôt vous connecter.",
  "This email is already verified. Please sign in to finish setting up your workspace.": "Cet e-mail est déjà confirmé. Connectez-vous pour terminer la configuration de votre espace.",
  "Invalid or expired verification token": "Lien de confirmation invalide ou expiré",
  "Invalid or expired reset token": "Lien de réinitialisation invalide ou expiré",
  "Invalid or expired invitation token": "Invitation invalide ou expirée",
  "User not found": "Utilisateur introuvable",
  // two-step sign-in
  "Enter the 6-digit code from your email.": "Saisissez le code à 6 chiffres reçu par e-mail.",
  "This code has expired. Please sign in again to get a new one.": "Ce code a expiré. Reconnectez-vous pour en recevoir un nouveau.",
  "That code is not right. Check the latest email and try again.": "Ce code n'est pas correct. Vérifiez le dernier e-mail et réessayez.",
  "Too many wrong codes. Please sign in again to get a new one.": "Trop de codes incorrects. Reconnectez-vous pour en recevoir un nouveau.",
  "We couldn't send your sign-in code. Please try again in a minute.": "Impossible d'envoyer votre code de connexion. Réessayez dans une minute.",
  "Your current password is not correct.": "Votre mot de passe actuel n'est pas correct.",
  "Choose whether to turn two-step sign-in on or off.": "Indiquez s'il faut activer ou désactiver la connexion en deux étapes.",
  "Two-step sign-in is on.": "La connexion en deux étapes est activée.",
  "Two-step sign-in is off.": "La connexion en deux étapes est désactivée.",
  // contracts
  "A signed contract cannot be edited — it's the record of what was agreed to.": "Un contrat signé ne peut pas être modifié : il fait foi de ce qui a été convenu.",
  "This contract was signed while you were editing it, so it can no longer be changed.": "Ce contrat a été signé pendant votre modification : il ne peut plus être changé.",
  "This contract was just updated or signed. Please open the latest link from your email.": "Ce contrat vient d'être modifié ou signé. Ouvrez le lien le plus récent reçu par e-mail.",
  "Nothing was changed": "Aucune modification",
  "Enter a valid recipient email": "Saisissez un e-mail de destinataire valide",
  "Add the contract terms, attach a document, or both": "Ajoutez les termes du contrat, joignez un document, ou les deux",
  "title, recipientName and recipientEmail are required": "Le titre, le nom et l'e-mail du destinataire sont requis",
  // platform console and team invitations
  "Company not found": "Société introuvable",
  "Team member not found": "Membre introuvable",
  "That email already belongs to an account. Use a different address for the company administrator.": "Cette adresse e-mail appartient déjà à un compte. Utilisez une autre adresse pour l'administrateur de la société.",
  "A company with that name already exists.": "Une société porte déjà ce nom.",
  "That company has no administrator on record": "Cette société n'a pas d'administrateur enregistré",
  "Company name is required": "Le nom de la société est obligatoire",
  "Company name must be at least 2 characters": "Le nom de la société doit comporter au moins 2 caractères",
  "The administrator's name is required": "Le nom de l'administrateur est obligatoire",
  "The administrator's email is required": "L'e-mail de l'administrateur est obligatoire",
  "you have not permission to do this action": "Vous n'avez pas l'autorisation d'effectuer cette action",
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
  // Notifications (stored in English by the server)
  "Funding request approved": "Demande de financement approuvée",
  "Funding request not approved": "Demande de financement non approuvée",
  "A donor replied": "Un donateur a répondu",
  "Company verified": "Société vérifiée",
  "Company verification needs attention": "La vérification de la société demande votre attention",
  "Your company is verified for Budget management.": "Votre société est vérifiée pour la Gestion budgétaire.",
};

// Activity log and notification sentences carry names, so they are matched
// by shape. Names and titles inside them are kept as written.
const REPLY_FR = { Interested: "Intéressé", "Needs more information": "Besoin de plus d'informations", Declined: "Refusé" };
const DECISION_FR = { approved: "approuvé", rejected: "refusé" };
const AS_ROLE_FR = { admin: "en tant qu'admin", editor: "en tant qu'éditeur", viewer: "en tant que lecteur", member: "en tant que membre" };
const ACTIVITY_PATTERNS = [
  [/^(.+) (created|deleted|updated) process "(.*)"$/s, (m) => `${m[1]} a ${{ created: "créé", deleted: "supprimé", updated: "mis à jour" }[m[2]]} le processus « ${m[3]} »`],
  [/^(.+) (created|deleted|updated) IRIS obligation "(.*)"$/s, (m) => `${m[1]} a ${{ created: "créé", deleted: "supprimé", updated: "mis à jour" }[m[2]]} l'obligation IRIS « ${m[3]} »`],
  [/^(.+) cancelled "(.*)"$/s, (m) => `${m[1]} a annulé « ${m[2]} »`],
  [/^(.+) deleted a comment on "(.*)"$/s, (m) => `${m[1]} a supprimé un commentaire sur « ${m[2]} »`],
  [/^(.+) deleted evidence "(.*)" from "(.*)"$/s, (m) => `${m[1]} a supprimé la preuve « ${m[2]} » de « ${m[3]} »`],
  [/^(.+) uploaded evidence "(.*)" to "(.*)"$/s, (m) => `${m[1]} a téléversé la preuve « ${m[2]} » dans « ${m[3]} »`],
  [/^(.+) imported (\d+) obligations? from the legislation library$/s, (m) => `${m[1]} a importé ${m[2]} obligation(s) depuis la bibliothèque législative`],
  [/^(.+) sent "(.*)" to (.+) for signature$/s, (m) => `${m[1]} a envoyé « ${m[2]} » à ${m[3]} pour signature`],
  [/^(.+) commented on "(.*)"$/s, (m) => `${m[1]} a commenté « ${m[2]} »`],
  [/^(.+) (approved|rejected) approval step "(.*)" on "(.*)"$/s, (m) => `${m[1]} a ${DECISION_FR[m[2]]} l'étape d'approbation « ${m[3]} » de « ${m[4]} »`],
  [/^(\d+) step\(s\) created for process (.+)$/s, (m) => `${m[1]} étape(s) créée(s) pour le processus ${m[2]}`],
  [/^(.+) accepted the workspace invitation$/s, (m) => `${m[1]} a accepté l'invitation à l'espace`],
  [/^(.+) changed their password$/s, (m) => `${m[1]} a changé son mot de passe`],
  [/^(.+) invited (.+) \((.+)\) as (\w+)$/s, (m) => `${m[1]} a invité ${m[2]} (${m[3]}) ${AS_ROLE_FR[m[4]] || `en tant que ${m[4]}`}`],
  [/^(.+) removed a team member from the workspace$/s, (m) => `${m[1]} a retiré un membre de l'espace`],
  [/^(.+) updated organization settings — (.*)$/s, (m) => `${m[1]} a mis à jour les paramètres de l'organisation — ${m[2]}`],
  [/^(.+) updated team member (.+)$/s, (m) => `${m[1]} a mis à jour le membre ${m[2]}`],
  [/^(.+) updated their profile information$/s, (m) => `${m[1]} a mis à jour son profil`],
  [/^(.+) and all of its data have been permanently deleted\.$/s, (m) => `${m[1]} et toutes ses données ont été définitivement supprimées.`],
  [/^(.+) created\. An invitation has been sent to (.+)\.$/s, (m) => `${m[1]} a été créée. Une invitation a été envoyée à ${m[2]}.`],
  [/^Company "(.*)" updated\.$/s, (m) => `Société « ${m[1]} » mise à jour.`],
  [/^Company "(.*)" updated\. A new invitation has been sent to (.+)\.$/s, (m) => `Société « ${m[1]} » mise à jour. Une nouvelle invitation a été envoyée à ${m[2]}.`],
  [/^Company "(.*)" updated, but the invitation to (.+) could not be sent\. Use Resend to try again\.$/s, (m) => `Société « ${m[1]} » mise à jour, mais l'invitation à ${m[2]} n'a pas pu être envoyée. Utilisez « Renvoyer » pour réessayer.`],
  [/^(.+) was created, but the invitation to (.+) could not be sent\. Use Resend to try again\.$/s, (m) => `${m[1]} a été créée, mais l'invitation à ${m[2]} n'a pas pu être envoyée. Utilisez « Renvoyer » pour réessayer.`],
  [/^The invitation to (.+?) could not be sent: (.*)$/s, (m) => `L'invitation à ${m[1]} n'a pas pu être envoyée : ${m[2]}`],
  [/^(.+) has already joined\.$/s, (m) => `${m[1]} a déjà rejoint Iris Monde.`],
  [/^(.+) has already joined the workspace\.$/s, (m) => `${m[1]} a déjà rejoint l'espace.`],
  [/^(.+) has already joined and signs in with that address, so it cannot be changed here\.$/s, (m) => `${m[1]} a déjà rejoint l'espace et se connecte avec cette adresse : elle ne peut pas être modifiée ici.`],
  [/^(.+) has already accepted their invitation\. They can use "forgot password" if they cannot sign in\.$/s, (m) => `${m[1]} a déjà accepté son invitation. En cas de problème de connexion, utilisez « Mot de passe oublié ».`],
  [/^A new invitation has been sent to (.+)\.$/s, (m) => `Une nouvelle invitation a été envoyée à ${m[1]}.`],
  [/^Process (.+) (deleted|updated)$/s, (m) => `Processus ${m[1]} ${m[2] === "deleted" ? "supprimé" : "mis à jour"}`],
  [/^Step (.+) created for process (.+)$/s, (m) => `Étape ${m[1]} créée pour le processus ${m[2]}`],
  [/^Step (.+) (completed|deleted|updated)$/s, (m) => `Étape ${m[1]} ${{ completed: "terminée", deleted: "supprimée", updated: "mise à jour" }[m[2]]}`],
  // notifications
  [/^"(.*)" was signed$/s, (m) => `« ${m[1]} » a été signé`],
  [/^Signed by (.+)$/s, (m) => `Signé par ${m[1]}`],
  [/^(.+) signed "(.*)"$/s, (m) => `${m[1]} a signé « ${m[2]} »`],
  [/^You own "(.*)"$/s, (m) => `Vous êtes responsable de « ${m[1]} »`],
  [/^Due (.+)$/s, (m) => `Échéance : ${m[1]}`],
  [/^Overdue: (.+)$/s, (m) => `En retard : ${m[1]}`],
  [/^Reminder: (.+) is due (.+)$/s, (m) => `Rappel : ${m[1]} arrive à échéance le ${m[2]}`],
  [/^(.+) (approved|rejected) — (.+)$/s, (m) => `${m[1]} ${DECISION_FR[m[2]]} — ${m[3]}`],
  [/^By a reviewer(?:: (.*))?$/s, (m) => `Par un examinateur${m[1] ? ` : ${m[1]}` : ""}`],
  [/^By (.+)$/s, (m) => `Par ${m[1]}`],
  [/^Step assigned to you: (.+)$/s, (m) => `Étape qui vous est assignée : ${m[1]}`],
  [/^(\d+) steps assigned to you$/s, (m) => `${m[1]} étapes vous sont assignées`],
  [/^In "(.*)", from (.+)$/s, (m) => `Dans « ${m[1]} », de la part de ${m[2]}`],
  [/^In "(.*)"$/s, (m) => `Dans « ${m[1]} »`],
  [/^(.+) joined the workspace$/s, (m) => `${m[1]} a rejoint l'espace`],
  [/^"(.*)" was approved and sent to the selected donors\.$/s, (m) => `« ${m[1]} » a été approuvée et envoyée aux donateurs choisis.`],
  [/^A donor replied to "(.*)": (Interested|Needs more information|Declined)\.$/s, (m) => `Un donateur a répondu à « ${m[1]} » : ${REPLY_FR[m[2]]}.`],
  [/^"(.*)" was not approved\.(.*)$/s, (m) => `« ${m[1]} » n'a pas été approuvée.${m[2]}`],
  [/^Your verification was not approved: (.*)$/s, (m) => `Votre vérification n'a pas été approuvée : ${m[1]}`],
];

const FR_PATTERNS = [
  [/^Too many failed sign-in attempts\. Try again in (\d+) minute\(s\), or reset your password\.$/,
    (m) => `Trop de tentatives de connexion échouées. Réessayez dans ${m[1]} minute(s), ou réinitialisez votre mot de passe.`],
  [/^Select no more than (\d+) donors$/, (m) => `Choisissez au plus ${m[1]} donateurs`],
  [/^(Request|Donor|Donor profile|Company|Document|Reply) not found$/, (m) => `${{
    Request: "Demande", Donor: "Donateur", "Donor profile": "Profil donateur", Company: "Entreprise", Document: "Document", Reply: "Réponse",
  }[m[1]]} introuvable`],
  ...ACTIVITY_PATTERNS,
];

export function translateServerMessage(message, lang, { patterns = true } = {}) {
  if (lang !== "fr" || typeof message !== "string" || !message) return message;
  const exact = FR[message.trim()];
  if (exact) return exact;
  if (!patterns) return message;
  for (const [re, fn] of FR_PATTERNS) {
    const m = message.trim().match(re);
    if (m) return fn(m).replace(/^Someone /, "Quelqu'un ");
  }
  return message;
}
