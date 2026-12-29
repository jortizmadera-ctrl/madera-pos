/* Madera POS settings (version 1.2). This is the only file you edit before uploading.
   1. Paste the firebaseConfig of the NEW Firebase project made for Madera POS (not taburete-pos). See SETUP.md.
   2. Fill in who runs Madera POS and where people can write. The privacy, terms, refund, cookie and accessibility pages show these.
   The Firebase web settings are not secret: the Firestore rules in firestore.rules are what keep each business's data apart. */
window.INDEXPOS_CONFIG = {
  firebase: {
    apiKey: "AIzaSyA0ehm7wRtrZsn9F6EFQ7pMy4BfjJo-ukg",
    authDomain: "madera-pos.pages.dev",      /* the address that Google's sign-in page shows: a small site of ours that answers for actually-1nd3xp05.firebaseapp.com (signin/). It is on the lists of Google Cloud (redirect address) and Firebase (authorized domain) */
    projectId: "actually-1nd3xp05",
    storageBucket: "actually-1nd3xp05.firebasestorage.app",
    messagingSenderId: "194863412636",
    appId: "1:194863412636:web:650a940ba93fbd59504459"
  },
  signIn: {
    email: true,
    google: true,
    apple: false          /* turn on only after Sign in with Apple is set up in Firebase (it needs an Apple Developer account) */
  },
  demo: true,             /* shows "Try it on this device": a practice business that never leaves the device */
  operator: "Jan L. Ortiz, doing business as Madera POS",           /* who runs Madera POS: your full name or your company's name */
  contactEmail: "actuallyindexpos@gmail.com",       /* where people write about help, privacy or deleting their data */
  mailingAddress: "Carretera 132, intersección Avenida Albizu Campos, Guayanilla, PR 00656",     /* a postal address in Puerto Rico for legal notices */
  legalUpdated: "2026-12-28",
  /* Madera POS 1.1 · plans. Paste the Stripe links here (see SETUP-BILLING.md). Use the test-mode links first. */
  billing: {
    pilotUntil: "2027-03-31",   /* free for businesses set up before April 1, 2027 (firestore.rules has the same date) */
    trialDays: 30,              /* free days for businesses set up after that */
    plans: {
      esencial: { price: 19, devices: 2, link: "" },   /* the Payment Link for Esencial: https://buy.stripe.com/... */
      completo: { price: 29, link: "" }                /* the Payment Link for Completo */
    },
    portal: ""                  /* the customer portal login link: https://billing.stripe.com/p/login/... */
  }
};
