/* Stonefire Arena online config. Fill this in (no rebuild needed), then reload.
   Firebase: console.firebase.google.com -> Project settings -> Your apps -> Web app -> config.
   Enable Authentication (Email/Password, optionally Google) and create a Firestore database; paste firebase/firestore.rules into its Rules tab.
   Cloudinary: cloudinary.com -> Settings -> Upload -> Upload presets -> add an UNSIGNED preset. Never put the API secret in this file. */
window.STONEFIRE_NET = {
  firebase: {
    apiKey: 'YOUR_API_KEY',
    authDomain: 'YOUR_PROJECT.firebaseapp.com',
    projectId: 'YOUR_PROJECT',
    storageBucket: 'YOUR_PROJECT.appspot.com',
    messagingSenderId: 'YOUR_SENDER_ID',
    appId: 'YOUR_APP_ID',
  },
  cloudinary: { cloudName: 'YOUR_CLOUD_NAME', uploadPreset: 'YOUR_UNSIGNED_PRESET' },
  // Optional TURN server for players behind strict NATs, e.g. [{ urls: 'turn:HOST:3478', username: 'u', credential: 'p' }]
  iceServers: [],
};
