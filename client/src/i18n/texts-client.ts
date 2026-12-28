/**
 * Hungarian half of the Next.js app's language files - the source of truth for every
 * user-facing string the frontend renders.
 *
 * The English overrides live in `texts-client-en.ts`, and `texts.ts` merges the two.
 * Components never import from this file directly, they go through `useTexts()` or
 * `getTexts(locale)` so the visitor's language is honoured. The one exception is a value
 * that is persisted or compared rather than displayed - see TourSignupDialog.
 *
 * The backend keeps its own pair, `server/src/i18n/texts-strapi*.ts`.
 */

import {
  MAX_COMPANY_NAME,
  TAX_NUMBER_DIGITS,
  MIN_PLACE_NAME,
  MIN_DOCUMENT_NUMBER,
} from "@/components/custom-ui-components/custom-text-input/input-length-limits";
import { PASSWORD_RULE_TESTS } from "@/utils/password-policy";

// Events
export const FEATURED_EVENTS_LABEL = "Kiemelt túrák";
export const FEATURED_EVENTS_SEARCH_LABEL = "Keresés a kiemelt túrák között";
export const EVENTS_LABEL = "Túráink";
export const EVENTS_SEARCH_LABEL = "Keresés az túrák között";

// Articles
export const FEATURED_ARTICLES_LABEL = "Kiemelt beszámolók";
export const FEATURED_ARTICLES_SEARCH_LABEL = "Keresés a kiemelt beszámolók között";
export const ARTICLES_LABEL = "Beszámolóink";
export const ARTICLES_SEARCH_LABEL = "Keresés a beszámolók között";
export const ARTICLE_TABLE_OF_CONTENTS_LABEL = "Útvonalunk";

// Blog
export const BLOG_LABEL = "Blogunk";
export const BLOG_SEARCH_LABEL = "Keresés a blogbejegyzések között";

// Content list
export const CONTENT_LIST_EMPTY_TITLE = "Nincs találat";
export const CONTENT_LIST_EMPTY_DESCRIPTION =
  "Egyelőre nincs ilyen típusú bejegyzés, ami a keresési feltételeknek megfelel";

// Pagination
export const PAGINATION_PAGE_LABEL = "Oldal";
export const PAGINATION_NAV_ARIA = "Lapozás";
export const PAGINATION_PREVIOUS_ARIA = "Előző oldal";
export const PAGINATION_NEXT_ARIA = "Következő oldal";

// Empty reason overlay (SearchableCardList)
export const EMPTY_REASON_DEFAULT_TITLE = "Ez a lista jelenleg még nem tartalmaz elemeket";
export const EMPTY_REASON_DEFAULT_TEXT = "Hamarosan ...";
export const EMPTY_REASON_CLOSE_LABEL = "Bezárás";

// Picture gallery
export const PICTURE_GALLERY_EMPTY_TITLE = "Nincsenek képek.";
export const PICTURE_GALLERY_EMPTY_DESCRIPTION =
  "Ehhez a galériához még nem tartoznak megjeleníthető képek.";

// Hero with text
export const HERO_WITH_TEXT_EMPTY_TITLE = "Nincsenek képek.";
export const HERO_WITH_TEXT_EMPTY_DESCRIPTION =
  "Ehhez a szekcióhoz még nem tartoznak megjeleníthető képek.";

export const TOUR_CALENDAR_LABEL = "Túranaptár";
export const TOUR_SIGNUP_HEADLINE = "Túrajelentkezés";

export const YOUTUBE_VIDEO_FALLBACK_TITLE = "YouTube videó";

// Metadata
export const SITE_TITLE = "Gyertek Velünk";
export const SITE_DESCRIPTION = "Túrák magyarországon és külföldön.";
export const LOGO_ALT_FALLBACK = "Gyertek velünk";

// Language switcher
// Language names stay in their own language (endonyms), so they are identical in every
// dictionary and deliberately not overridden in texts-en.
export const LANGUAGE_SWITCHER_LABEL = "Nyelv";
export const LANGUAGE_NAMES: Record<string, string> = {
  hu: "Magyar",
  en: "English",
};
export const LANGUAGE_SHORT_NAMES: Record<string, string> = {
  hu: "HU",
  en: "EN",
};

// Header
export const HEADER_NAV_LABEL = "Főnavigáció";
export const HEADER_ACCOUNT_MENU_LABEL = "Fiók";
export const HEADER_MENU_TOGGLE_LABEL = "Menü";
export const SCROLL_TO_TOP_LABEL = "Görgetés az oldal tetejére";

// General
export const SEARCH_PLACEHOLDER = "Keresés";
export const DIALOG_CONFIRM_LABEL = "OK";
export const DIALOG_CANCEL_LABEL = "Mégse";
export const DIALOG_PROCEED_LABEL = "Megerősít";
export const LOADING_LABEL = "Töltés...";
export const GO_HOME_LABEL = "Vissza a főoldalra";
export const SERVER_SIDE_ERROR_LABEL = "Szerver oldali hiba";
export const PAGE_NOT_FOUND_LABEL = "Az oldal nem található";
export const ERROR_LABEL = "Hiba történt, nagyon sajnáljuk. Próbáld újra később.";
export const NOT_FOUND_LABEL =
  "Sajnáljuk, ez az oldal jól elvándorolt, vagy csak egyszerűen hibás a link.";
export const TRY_AGAIN_LABEL = "Próbáld újra";
export const MANDATORY_CHECKBOX_TOOLTIP = "Kötelezően kipipálandó";

export const CARD_PERSON = "Fő";
export const CURRENCY = "Ft";
/** Shown only where prices have a euro estimate, i.e. not on the Hungarian site */
export const EURO_PRICE_NOTE =
  "Az euróösszeg közelítő, tájékoztató jellegű. A fizetés forintban történik.";
export const DIFFICULTY_LABEL = "Nehézség";

export const FORM_LABELS = {
  firstName: "Keresztnév",
  lastName: "Vezetéknév",
  email: "Email",
  telephone: "Telefon",
  phone: "Telefonszám",
  submit: "Regisztráció",
  startDate: "Kezdés dátuma",
  endDate: "Befejezés dátuma",
  registrationDeadline: "Jelentkezési határidő",
  price: "Részvételi díj (/fő)",
  country: "Ország",
  city: "Város",
  zip: "Irányítószám",
  street: "Utca",
  houseNumber: "Házszám",
};

export const MESSAGES = {
  emailInvalid: "Érvényes email címet adj meg",
  invalidFirstName: "Add meg a keresztneved",
  invalidLastName: "Add meg a vezetékneved",
  invalidTelephone: "Érvényes telefonszámot adj meg. ",
  enterPhoneNumber: "Add meg a telefonszámod. ",
  invalidCountry: "Válassz országot",
  invalidCity: "Add meg a várost",
  invalidZip: "Add meg az irányítószámot",
  invalidStreet: "Add meg az utcát",
  invalidHouseNumber: "Add meg a házszámot",
  someThingWentWrong: "Hiba történt. Kérjük, próbáld újra később.",
  failedToSubscribe: "Sikertelen feliratkozás.",
  succesfullySubscribed: "Sikeresen feliratkoztál a hírlevelünkre!",
  emailAlreadySubscribed: "Ez az email cím már fel van iratkozva a hírlevélre.",
  failedToSubscribeToEvent: "Sikertelen jelentkezés.",
  succesfullySubscribedToEvent: "Sikeres jelentkezés.",
  recaptchaFailed: "A biztonsági ellenőrzés sikertelen. Kérjük, próbálja újra.",
  invalidPassword: "A jelszónak legalább 6 és legfeljebb 15 karakter hosszúnak kell lennie",
  loginFailed: "Hibás email cím vagy jelszó.",
  sessionExpired: "A bejelentkezésed lejárt. Kérjük, jelentkezz be újra.",
  emailAlreadyTaken: "Ez az email cím már regisztrálva van.",
  registrationFailed: "Sikertelen regisztráció. Kérjük, próbálja újra.",
  invalidOperation: "Érvénytelen művelet.",
  tryAgain: "Hiba történt. Kérjük, próbálja újra.",
  passwordMismatch: "A két jelszó nem egyezik meg.",
  passwordNeedsUppercase: "A jelszónak tartalmaznia kell legalább egy nagybetűt.",
  passwordNeedsLowercase: "A jelszónak tartalmaznia kell legalább egy kisbetűt.",
  passwordNeedsSpecial: "A jelszónak tartalmaznia kell legalább egy speciális karaktert.",
  registrationEmailSent:
    "Regisztráció sikeres! Kérjük, erősítsd meg az email címedet a kiküldött levélben lévő linkre kattintva.",
  registrationEmailNotSent:
    "A fiókod létrejött, de a megerősítő emailt nem sikerült elküldeni.",
  emailNotConfirmed:
    "Ez az email cím már regisztrálva van, de még nincs megerősítve. Kérjük, erősítsd meg az email címedet a kiküldött levélben lévő linkre kattintva.",
  confirmationEmailResent:
    "Elküldtük az új megerősítő emailt. Kérjük, nézd meg a postafiókodat (a spam mappát is).",
  confirmationEmailResendFailed:
    "Nem sikerült elküldeni a megerősítő emailt. Kérjük, próbáld újra később.",
  confirmEmailSuccess: "Az email cím sikeresen megerősítve! Most már bejelentkezhetsz.",
  confirmEmailFailed: "Az email cím megerősítése sikertelen. A link érvénytelen vagy lejárt.",
  confirmEmailInvalidLink: "Érvénytelen megerősítési link.",
  profileSaveSuccess: "Az adataid sikeresen elmentve.",
  profileSaveFailed: "Mentés sikertelen. Kérjük, próbáld újra.",
  missingProfileData: "Kérjük, töltsd ki a profilodon az alapadatokat a jelentkezés előtt.",
  loginRequired: "A jelentkezéshez kérjük, jelentkezz be.",
  newsletterSubscribeSuccess: "Sikeresen feliratkoztál a hírlevélre.",
  newsletterUnsubscribeSuccess: "Sikeresen leiratkoztál a hírlevélről.",
  newsletterToggleFailed: "Hiba történt. Kérjük, próbálja újra.",
  contactRequestSuccess: "Köszönjük! Hamarosan felvesszük veled a kapcsolatot.",
  contactRequestFailed: "Nem sikerült elküldeni. Kérjük, próbáld újra később.",
  contactRequestAlreadyExists:
    "Ezzel a kapcsolati adattal már kaptunk tőled megkeresést. Hamarosan felvesszük veled a kapcsolatot!",
  invalidName: "Add meg a neved.",
  invalidPhone: "Add meg a telefonszámod.",
  invalidContactEmail: "Add meg az email címedet.",
};

// Auth
export const AUTH_LOGIN_LABEL = "Bejelentkezés";
export const AUTH_REGISTER_LABEL = "Regisztráció";
export const AUTH_LOGOUT_LABEL = "Kijelentkezés";
export const AUTH_PASSWORD_LABEL = "Jelszó";
export const AUTH_DIVIDER_LABEL = "vagy";
export const AUTH_NO_ACCOUNT_HINT = "Még nincs fiókod?";
export const AUTH_WELCOME_MESSAGE = "Örülünk, hogy itt vagy.";
export const AUTH_PROFILE_NAV_LABEL = "Profilod";
export const YOUR_PROFILE_TITLE = "Profilod";
export const AUTH_FORGOT_PASSWORD_LABEL = "Elfelejtett jelszó?";
export const AUTH_FORGOT_PASSWORD_TITLE = "Elfelejtett jelszó";
export const AUTH_FORGOT_PASSWORD_SUCCESS =
  "Ha ez az email cím regisztrálva van, hamarosan kapsz egy linket. A link 1 óráig érvényes.";
export const AUTH_RESET_PASSWORD_TITLE = "Új jelszó beállítása";
export const AUTH_NEW_PASSWORD_LABEL = "Új jelszó";
export const AUTH_CONFIRM_PASSWORD_LABEL = "Jelszó megerősítése";
export const AUTH_BACK_TO_LOGIN = "← Vissza a bejelentkezéshez";
export const AUTH_HAS_ACCOUNT_HINT = "Már van fiókod?";
export const AUTH_CONFIRM_EMAIL_TITLE = "Email megerősítés";
export const AUTH_RESEND_CONFIRMATION_LINK = "ide kattintva új megerősítő emailt kapsz";
export const AUTH_RESEND_CONFIRMATION_PREFIX = " Ha nem kaptad meg a levelet, ";

export const PASSWORD_RULES = [
  {
    label: "Legalább 6, legfeljebb 15 karakter",
    test: PASSWORD_RULE_TESTS.length,
  },
  { label: "Kis- és nagybetű", test: PASSWORD_RULE_TESTS.mixedCase },
  { label: "Speciális karakter (pl. !@#$%)", test: PASSWORD_RULE_TESTS.special },
];
export const AUTH_INVALID_RESET_LINK = "Érvénytelen vagy lejárt link.";
export const AUTH_SAVE_LABEL = "Mentés";
export const AUTH_SHOW_PASSWORD_LABEL = "Jelszó megjelenítése";
export const AUTH_HIDE_PASSWORD_LABEL = "Jelszó elrejtése";
export const AUTH_TERMS_ACCEPT_PREFIX = "Elolvastam és elfogadom az ";
export const AUTH_TERMS_LINK_LABEL = "ÁSZF-et";
export const AUTH_TERMS_ACCEPT_INFIX = " és az ";
export const AUTH_PRIVACY_LINK_LABEL = "Adatvédelmi tájékoztatót";
export const AUTH_TERMS_ACCEPT_SUFFIX = ".";
export const AUTH_TERMS_REQUIRED_ERROR =
  "Az ÁSZF és az Adatvédelmi tájékoztató elfogadása kötelező a regisztrációhoz.";

// Profile
export const PROFILE_TITLE = "Profilom";
export const PROFILE_BASIC_DATA_SECTION = "Alapadatok";
export const PROFILE_ADDRESS_SECTION = "Cím";
export const PROFILE_MY_TOURS_SECTION = "Túráid";
export const PROFILE_NO_TOURS_MESSAGE = "Még nem jelentkeztél túrára.";
export const PROFILE_PAYMENT_PENDING = "Befizetés folyamatban";
export const PROFILE_PAYMENT_DEPOSIT_PAID = "Előleg befizetve";
export const PROFILE_PAYMENT_PAID = "Befizetve";
export const PROFILE_PAYMENT_CANCELLED = "Lemondva";
export const PROFILE_NEWSLETTER_SECTION = "Hírlevél";
export const PROFILE_NEWSLETTER_SUBSCRIBE_LABEL = "Feliratkozom a hírlevélre";
export const PROFILE_INCOMPLETE_WARNING =
  "A neved, telefonszámod és lakcímed nincs kitöltve. Ezek elengedhetetlenek a túrajelentkezéshez.";
export const PROFILE_BASIC_DATA_READONLY_INFO =
  "Az alapadatok nem módosíthatók. A változást emailben vagy telefonon tudod jelezni.";
export const PROFILE_SIGNUP_DETAILS_SHOW = "Jelentkezés részleteinek megtekintése";
export const PROFILE_SIGNUP_DETAILS_HIDE = "Részletek elrejtése";
export const PROFILE_TOURS_STAT_LABEL = "Túrajelentkezés";
export const PROFILE_NEWSLETTER_HINT = "Értesülj elsőként az induló túráinkról.";

// Event signup confirmation
export const SIGNUP_BUTTON_LABEL = "Jelentkezés";
export const SIGNUP_CONFIRM_TITLE = "Biztos, hogy jelentkezel erre a túrára?";
export const SIGNUP_CONFIRM_YES = "Igen";
export const SIGNUP_CONFIRM_NO = "Nem";
export const SIGNUP_CONFIRM_AWAIT_EMAIL_LABEL =
  "Tisztában vagyok az ÁSZF és az Adatvédelmi tájékoztató tartalmával, elolvastam az utazási szerződést";
export const SIGNUP_TOUR_INFO_IN_PROFILE =
  "A túrajelentkezési információk megtalálhatók a profilodban. A jelentkezésről email értesítést is kapsz, ahol további információkat találsz a túráról, a fizetésről és a további lépésekről.";
export const SIGNUP_LOGIN_REQUIRED = "A jelentkezéshez kérjük,";
export const SIGNUP_LOGIN_LINK = "jelentkezz be";
export const SIGNUP_PROFILE_INCOMPLETE = "A jelentkezéshez kérjük, töltsd ki az";
export const SIGNUP_PROFILE_LINK = "alapadataidat és lakcímedet a profilodon";
export const SIGNUP_ALREADY_SIGNED_UP = "Már jelentkeztél erre a túrára.";
export const SIGNUP_DEADLINE_PASSED_WARNING =
  "Erre a túrára már nem lehet jelentkezni, a jelentkezési határidő lejárt.";
export const SIGNUP_SUCCESS_TITLE = (eventTitle: string) => `Sikeres jelentkezés: ${eventTitle}`;
export const SIGNUP_SUCCESS_CONTENT =
  "Köszönjük hogy regisztráltál a túránkra! Hamarosan jelentkezünk!";
export const SIGNUP_SUCCESS_EMAIL_INFO = "Emailben értesítünk a következő lépésekről";
export const SIGNUP_SUCCESS_PROFILE_INFO = "A jelentkezésed részletei a profilodban megtalálhatók";
export const SIGNUP_SUCCESS_OK_LABEL = "Rendben";
export const SIGNUP_ASZF_BUTTON_LABEL = "ÁSZF megtekintése";
export const SIGNUP_PRIVACY_BUTTON_LABEL = "Adatvédelmi tájékoztató";
export const SIGNUP_TOUR_CONTRACT_LABEL = "Utazási szerződés";

// Signup dialog steps
export const SIGNUP_DIALOG_TITLE_PREFIX = "Jelentkezés";
export const SIGNUP_STEP_BILLING = "Számlázási adatok";
export const SIGNUP_STEP_TRAVEL = "Utazási adatok";
export const SIGNUP_STEP_COMPANIONS = "Túratársak";
export const SIGNUP_STEP_SUMMARY = "Összegzés";
export const SIGNUP_NEXT_LABEL = "Következő";
export const SIGNUP_BACK_LABEL = "Vissza";
export const SIGNUP_CLOSE_LABEL = "Bezárás";
export const SIGNUP_ABORT_CONFIRM_TITLE = "Megszakítás";
export const SIGNUP_ABORT_CONFIRM_CONTENT =
  "Biztosan meg szeretnéd szakítani a jelentkezést? A megadott adatok elvesznek.";
export const SIGNUP_ABORT_CONFIRM_CANCEL = "Mégse";
export const SIGNUP_ABORT_CONFIRM_PROCEED = "Megszakít";

export const SIGNUP_VALIDATION = {
  required: "Kötelező mező",
  missingAddress: "Hiányzó lakcím a profilból",
  birthDateTooEarly: "A születési dátum nem lehet korábbi 1950.01.01-nél",
  birthDateTooLate: "Legalább 18 évesnek kell lenned a jelentkezéshez",
  issueDateOutOfRange: "A kiállítási dátumnak a születési dátum és a mai nap között kell lennie",
  issueDateAfterExpiry: "A kiállítási dátumnak korábbinak kell lennie az érvényességi dátumnál",
  expiryDateOutOfRange:
    "Az érvényességi dátumnak a kiállítási dátum és a jelenlegi dátum + 30 év között kell lennie",
  expiryBeforeStartDate: "Lejáró okmány érvényességi idő túrakezdés előtt",
  taxNumberInvalid: `Az adószámnak pontosan ${TAX_NUMBER_DIGITS} számjegyből kell állnia (pl. 12345678-1-42)`,
  companyNameTooLong: `A cégnév maximum ${MAX_COMPANY_NAME} karakter hosszú lehet`,
  birthCountryRequired: "Add meg az ország nevét",
  birthPlaceTooShort: `A helység neve legalább ${MIN_PLACE_NAME} karakter kell legyen`,
  documentNumberTooShort: `Az okmányszámnak legalább ${MIN_DOCUMENT_NUMBER} karakterből kell állnia`,
};
export const SIGNUP_SUBMIT_LABEL = "Küldés";

// Billing step
export const SIGNUP_BILLING_INFO = "Az alábbi adatok a profilodból vannak előre kitöltve.";
export const SIGNUP_BILLING_WANT_INVOICE = "Számlát kérek";
export const SIGNUP_BILLING_COMPANY_NAME = "Cégnév";
export const SIGNUP_BILLING_TAX_NUMBER = "Adószám";
export const SIGNUP_BILLING_ADDRESS_LABEL = "Cím";

// Travel step
export const SIGNUP_TRAVEL_BIRTH_COUNTRY = "Születési ország";
export const SIGNUP_TRAVEL_BIRTH_PLACE = "Születési hely";
export const SIGNUP_TRAVEL_BIRTH_DATE = "Születési dátum";
export const SIGNUP_TRAVEL_DOCUMENT_TYPE = "Utazási okmány típusa";
export const SIGNUP_TRAVEL_DOCUMENT_NUMBER = "Okmány száma";
export const SIGNUP_TRAVEL_DOCUMENT_ISSUE_DATE = "Kiállítás dátuma";
export const SIGNUP_TRAVEL_DOCUMENT_EXPIRY_DATE = "Lejárat dátuma";
export const SIGNUP_TRAVEL_ALLERGIES = "Allergia vagy betegség, amiről jó ha tudunk (opcionális)";
export const SIGNUP_TRAVEL_FB_LINK = "Facebook profil link (opcionális)";
export const SIGNUP_TRAVEL_FB_INFO =
  "A Facebook linkedet a közös kommunikációt megkönnyítő csoportba való meghíváshoz kérjük be. A csoportban osztjuk meg a túrával kapcsolatos legfrissebb információkat.";
export const SIGNUP_DOCUMENT_TYPE_PASSPORT = "Útlevél";
export const SIGNUP_DOCUMENT_TYPE_ID_CARD = "Személyi igazolvány";
export const SIGNUP_DOCUMENT_TYPE_STUDENT_CARD = "Diákigazolvány";

// Companions step
export const SIGNUP_BIRTH_COUNTRY_OTHER = "Egyéb";
export const SIGNUP_COMPANION_ADD_BUTTON = "Túratárs hozzáadása";
export const SIGNUP_COMPANION_INFO =
  'Ha mást is szeretnél túrára regisztrálni, kattints a "Túratárs hozzáadása" gombra.';
export const SIGNUP_COMPANION_MAX_INFO =
  "Maximum 5 túratársat lehet online hozzáadni. Ha többen szeretnétek részt venni, kérjük előbb vegyétek fel velünk telefonon vagy személyesen a kapcsolatot.";
export const SIGNUP_COMPANION_TITLE = (i: number) => `${i}. túratárs`;
export const SIGNUP_COMPANION_REMOVE = "Eltávolítás";

// Summary step
export const SIGNUP_SUMMARY_TRAVELER_UNIT = "fő";
export const SIGNUP_SUMMARY_TRAVELERS = "Utazók száma";
export const SIGNUP_SUMMARY_TRAVELER_NAMES = "Utazók nevei";
export const SIGNUP_SUMMARY_SCHEDULE = "Ütemezés";
export const SIGNUP_SUMMARY_TOTAL_PRICE = "Fizetendő végösszeg";
export const SIGNUP_SUMMARY_NOTES = "Megjegyzés (opcionális)";

// Gallery slideshow (nav arrows, dots, play/pause)
export const GALLERY_PREV_IMAGE_ARIA = "Előző kép";
export const GALLERY_NEXT_IMAGE_ARIA = "Következő kép";
export const GALLERY_DOT_IMAGE_ARIA = (idx: number) => `${idx + 1}. kép`;
export const GALLERY_POSITION_LABEL = (current: number, total: number) => `${current} / ${total}`;
export const GALLERY_POSITION_ARIA = (current: number, total: number) =>
  `${total} képből a ${current}.`;
export const GALLERY_PAUSE_ARIA = "Automatikus váltás megállítása";
export const GALLERY_PLAY_ARIA = "Automatikus váltás indítása";

// Magnify affordance and the fullscreen image overlay it opens
export const IMAGE_MAGNIFY_ARIA = "Kép megtekintése teljes képernyőn";
export const IMAGE_LIGHTBOX_ARIA = "Kép teljes képernyőn";
export const GALLERY_MAGNIFY_ARIA = "Galéria megtekintése teljes képernyőn";
export const GALLERY_LIGHTBOX_ARIA = "Galéria teljes képernyőn";
export const LIGHTBOX_CLOSE_ARIA = "Teljes képernyős nézet bezárása";

// Footer social links
export const FOOTER_FACEBOOK_ARIA = "Látogass el Facebook oldalunkra";
export const FOOTER_INSTAGRAM_ARIA = "Látogass el Instagram oldalunkra";
export const FOOTER_TIKTOK_ARIA = "Látogass el TikTok oldalunkra";
export const FOOTER_YOUTUBE_ARIA = "Látogass el YouTube oldalunkra";

// Socials block
export const SOCIALS_EMBED_LOAD_ERROR =
  "A tartalom betöltése nem sikerült. Ennek gyakran egy hirdetésblokkoló (AdBlock) böngészőbővítmény az oka - kérjük, kapcsold ki, majd töltsd újra az oldalt.";
export const SOCIALS_FACEBOOK_LABEL = "Facebook";
export const SOCIALS_INSTAGRAM_LABEL = "Instagram";
export const SOCIALS_TIKTOK_LABEL = "TikTok";
export const SOCIALS_YOUTUBE_LABEL = "YouTube";

// Cookie consent - banner
export const COOKIE_BANNER_TITLE = "Sütik használata";
export const COOKIE_BANNER_DESCRIPTION =
  "Ez a weboldal sütiket és hasonló technológiákat használ a működéséhez, a biztonságos bejelentkezéshez és a látogatói statisztikákhoz. A funkcionális és analitikai sütik elfogadásával hozzájárulsz adatok gyűjtéséhez a Google számára.";
export const COOKIE_BANNER_ACCEPT_ALL = "Elfogadom";
export const COOKIE_BANNER_DECLINE = "Elutasítom";
export const COOKIE_BANNER_SETTINGS = "Beállítások";

// Cookie consent - preferences dialog
export const COOKIE_PREFS_TITLE = "Cookie beállítások";
export const COOKIE_PREFS_ACCEPT_ALL = "Összes elfogadása";
export const COOKIE_PREFS_REJECT_ALL = "Összes elutasítása";
export const COOKIE_PREFS_SAVE = "Mentés";
export const COOKIE_PREFS_CLOSE = "Bezárás";

// Cookie consent - categories
export const COOKIE_NECESSARY_TITLE = "Szükséges sütik";
export const COOKIE_NECESSARY_DESCRIPTION =
  "Ezek a sütik elengedhetetlenek a weboldal alapvető működéséhez. Nélkülük az oldal nem tud megfelelően működni.";
export const COOKIE_FUNCTIONAL_TITLE = "Funkcionális sütik";
export const COOKIE_FUNCTIONAL_DESCRIPTION =
  "A Google reCAPTCHA v3 szolgáltatás segít kiszűrni az automatizált robotokat az űrlapok beküldésekor. Adatokat továbbít a Google számára (IP-cím, böngészőadatok).";
export const COOKIE_ANALYTICS_TITLE = "Analitika";
export const COOKIE_ANALYTICS_DESCRIPTION =
  "Ezek a sütik segítenek megérteni, hogyan használják a látogatók a weboldalt, és lehetővé teszik a felhasználói élmény javítását. A Google Analytics névtelen statisztikákat gyűjt az oldalhasználatról.";

// Cookie consent - table headers
export const COOKIE_TABLE_NAME = "Név";
export const COOKIE_TABLE_DOMAIN = "Domain";
export const COOKIE_TABLE_EXPIRATION = "Lejárat";
export const COOKIE_TABLE_DESCRIPTION = "Leírás";

// Cookie consent - cookie descriptions
export const COOKIE_JWT_DESC = "Bejelentkezési munkamenet azonosítója";
export const COOKIE_EMAIL_DESC = "Bejelentkezett felhasználó email-je";
export const COOKIE_CC_DESC = "Cookie-hozzájárulási beállítások";
export const COOKIE_RECAPTCHA_DESC = "Google reCAPTCHA bot-azonosítás";
export const COOKIE_GA_DESC = "Megkülönbözteti a felhasználókat (Google Analytics)";
export const COOKIE_GA_SESSION_DESC = "Munkamenet állapotának megőrzése (Google Analytics)";

// Contact request form
export const CONTACT_REQUEST_TITLE = "Kapcsolatfelvétel";
export const CONTACT_REQUEST_SUBTITLE_PREFIX = "Még nem állsz készen ";
export const CONTACT_REQUEST_SUBTITLE_LINK = "fiókot";
export const CONTACT_REQUEST_SUBTITLE_SUFFIX =
  " csinálni? Nagyon új még neked a túrázás, inkább előbb hallanál még róla többet? Semmi gond! Adj meg néhány adatot és felvesszük veled a kapcsolatot.";
export const CONTACT_REQUEST_NAME_LABEL = "Neved";
export const CONTACT_REQUEST_PHONE_LABEL = "Telefonszámod";
export const CONTACT_REQUEST_EMAIL_LABEL = "Email címed";
export const CONTACT_REQUEST_PREFERRED_LABEL = "Hogyan keressünk?";
export const CONTACT_REQUEST_PHONE_OPTION = "Telefonon keress";
export const CONTACT_REQUEST_EMAIL_OPTION = "Emailben keress";
export const CONTACT_REQUEST_SUBMIT_LABEL = "Küldés";
export const CONTACT_REQUEST_NEW_REQUEST_LABEL = "Küldök másikat";

// Calendar
// The calendar grid starts the week on Monday, so these do too.
export const CALENDAR_DAYS_OF_WEEK = [
  "Hétfő",
  "Kedd",
  "Szerda",
  "Csütörtök",
  "Péntek",
  "Szombat",
  "Vasárnap",
];
export const CALENDAR_DAYS_OF_WEEK_SHORT = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];
export const CALENDAR_MONTH_NAMES = [
  "Január",
  "Február",
  "Március",
  "Április",
  "Május",
  "Június",
  "Július",
  "Augusztus",
  "Szeptember",
  "Október",
  "November",
  "December",
];
export const CALENDAR_MONTH_NAMES_SHORT = [
  "JAN",
  "FEB",
  "MÁR",
  "ÁPR",
  "MÁJ",
  "JÚN",
  "JÚL",
  "AUG",
  "SZEP",
  "OKT",
  "NOV",
  "DEC",
];
export const CALENDAR_TODAY_LABEL = "Ma";
export const CALENDAR_ARIA_LABEL = (year: number, month: string) => `Túranaptár, ${year}. ${month}`;
export const CALENDAR_PICK_MONTH_ARIA = (year: number, month: string) =>
  `Hónap választása, most: ${year}. ${month}`;
export const CALENDAR_PREV_MONTH_ARIA = "Előző hónap";
export const CALENDAR_NEXT_MONTH_ARIA = "Következő hónap";
export const CALENDAR_UPCOMING_TITLE = "Közelgő túrák";
export const CALENDAR_UPCOMING_EMPTY = "Jelenleg nincs meghirdetett túra.";
export const CALENDAR_MONTH_TOURS_TITLE = (month: string) => `${month}i túrák`;
export const CALENDAR_MONTH_TOURS_EMPTY = "Ebben a hónapban nincs túra.";
export const CALENDAR_ALL_TOURS_LABEL = "Összes túránk";
export const CALENDAR_LEGEND_UPCOMING = "Közelgő túra";
export const CALENDAR_LEGEND_PAST = "Lezajlott túra";
export const CALENDAR_LEGEND_TODAY = "Mai nap";
export const CALENDAR_PAST_BADGE = "Lezajlott";
export const CALENDAR_DAY_COUNT = (days: number) => `${days} nap`;
export const DATE_INVALID = "Érvénytelen dátum";

// Cookie consent - data values
export const COOKIE_DOMAIN_SITE = "saját weboldal";
export const COOKIE_DOMAIN_GOOGLE = "google.com";
export const COOKIE_EXPIRY_7_DAYS = "7 nap";
export const COOKIE_EXPIRY_6_MONTHS = "6 hónap";
export const COOKIE_EXPIRY_1_YEAR = "1 év";
export const COOKIE_EXPIRY_2_YEARS = "2 év";

// Strapi page slugs referenced from code. These are content, not route segments, so
// nothing translates them at render time - each locale holds its own slug, and the
// matching page has to exist in Strapi under exactly this slug.
// Links go through useLocalizedPath() to pick up the locale prefix.
export const TERMS_LINK = "/aszf";
export const PRIVACY_LINK = "/adatvedelem";
export const TRAVEL_CONTRACT_LINK = "/utazasi-szerzodes";

// Slugs of the Strapi pages the section routes load their blocks from.
export const REPORTS_PAGE_SLUG = "beszamolok";
export const BLOG_PAGE_SLUG = "blog";
