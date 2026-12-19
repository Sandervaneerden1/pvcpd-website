# Website Personeelsvereniging Chemiepark Delfzijl

Statische website (één `index.html`, geen build-stap nodig).

## Online zetten met Vercel

1. Log in op [vercel.com](https://vercel.com) met je GitHub-account.
2. Kies **Add New… → Project** en importeer de repo `pvcpd-website`.
3. Laat **Framework Preset** op *Other* staan, laat Build Command en Output Directory leeg.
4. Klik **Deploy**. Elke nieuwe commit op de standaardbranch wordt daarna automatisch online gezet.

## Aanmeldformulier per e-mail

Het formulier op *Lid worden* stuurt elke aanmelding via `api/aanmelden.js` als e-mail naar de ledenadministratie, die hem daarna in Banster invoert. Het versturen gaat via [Resend](https://resend.com).

Stel in Vercel onder **Settings → Environment Variables** in:

| Naam | Waarde |
|---|---|
| `RESEND_API_KEY` | API-sleutel uit Resend (API Keys → Create API Key) |
| `AANMELD_NAAR` | e-mailadres dat de aanmeldingen ontvangt (meerdere: scheiden met komma's) |
| `AANMELD_VAN` | optioneel: afzender, bijv. `PV Chemiepark Delfzijl <aanmelden@pvcpd.nl>` |

De functie draait in Frankfurt (`regions` in `vercel.json`). Kies bij het toevoegen van het domein in Resend de regio **eu-west-1 (Ireland)**, zodat de mails ook in de EU worden verwerkt. Wil je de regio later wijzigen, dan moet je het domein opnieuw toevoegen. Zolang je nog vanaf `onboarding@resend.dev` verstuurt, gaan de mails via de VS.

Zonder `AANMELD_VAN` wordt verstuurd vanaf `onboarding@resend.dev`. Dat werkt alleen naar het e-mailadres waarmee je Resend-account is aangemaakt. Om naar andere adressen te sturen: verifieer het domein pvcpd.nl in Resend (Domains) en zet `AANMELD_VAN` op een adres van dat domein.

Na het wijzigen van een variabele: **Deployments → … → Redeploy**.

## Foto's

Sfeerfoto's staan in de map `img/` (rechtenvrij, van [Unsplash](https://unsplash.com/license)). Per activiteit staat in `index.html` een regel in `FOTO`; een activiteit zonder foto krijgt een illustratie. Eigen foto vervangen: zet een nieuwe `.jpg` met dezelfde naam in `img/` (liefst 1200 × 700 pixels). Bij de nieuwsberichten wordt de kleine versie `naam-k.jpg` gebruikt. De kleine foto's bij *Plannen voor 2027* heten `plan-....jpg` (240 × 168 pixels, of 480 × 336 voor scherpe schermen).

## Let op

Het ideeënformulier en de nieuwsbriefaanmelding controleren alleen de invoer en versturen nog niets.
