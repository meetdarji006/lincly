const EMAIL_KEY = "lincly_portal_login_otp_email";
const PWD_KEY = "lincly_portal_login_otp_pwd";

export function saveLoginOtpCredentials(email, password) {
  sessionStorage.setItem(EMAIL_KEY, email);
  sessionStorage.setItem(PWD_KEY, password);
}

export function getLoginOtpCredentials() {
  return {
    email: sessionStorage.getItem(EMAIL_KEY) || "",
    password: sessionStorage.getItem(PWD_KEY) || "",
  };
}

export function clearLoginOtpCredentials() {
  sessionStorage.removeItem(EMAIL_KEY);
  sessionStorage.removeItem(PWD_KEY);
}
