// Firebase 設定（用來做 Google／Email 登入與雲端書庫）
// 步驟見 README.md「設定登入」。這段設定本來就會公開在網頁上，不是密碼，可以放進 GitHub。
// 還沒設定前保持 null，網站會以「訪客模式」運作（資料只存在這台電腦）。
window.LS_FIREBASE = null;

/* 設定好後改成像這樣（把值換成 Firebase 主控台給你的）：
window.LS_FIREBASE = {
  apiKey: "AIza...",
  authDomain: "你的專案.firebaseapp.com",
  projectId: "你的專案",
  storageBucket: "你的專案.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/
