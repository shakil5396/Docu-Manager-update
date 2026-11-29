(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const form = $('loginForm'); if (!form) return;
  let registering = false, verificationEmail = '', resendTimer = null;
  const errorBox = $('authError');
  const showError = message => { errorBox.textContent = message; errorBox.hidden = false; errorBox.classList.remove('is-success'); };
  const clearError = () => { errorBox.textContent = ''; errorBox.hidden = true; errorBox.classList.remove('is-success'); };
  const setMode = value => {
    registering = value; clearError(); $('verificationPanel').hidden = true; form.hidden = false;
    $('authTitle').textContent = value ? 'Create your account' : 'Sign In';
    $('authIntro').textContent = value ? 'A private place for the files you value.' : 'Access your Document Manager account';
    $('nameWrap').hidden = !value; $('confirmPasswordWrap').hidden = !value;
    form.elements.name.required = value; form.elements.confirmPassword.required = value;
    form.elements.password.autocomplete = value ? 'new-password' : 'current-password';
    document.querySelectorAll('[data-password-toggle]').forEach(button => { const input = button.parentElement.querySelector('input'); input.type = 'password'; button.textContent = 'Show'; button.setAttribute('aria-label', input.name === 'confirmPassword' ? 'Show confirmation password' : 'Show password'); button.setAttribute('aria-pressed', 'false'); });
    form.querySelector('button[type=submit]').innerHTML = value ? 'Create account <span>→</span>' : 'Sign in <span>→</span>';
    $('switchPrompt').textContent = value ? 'Already have an account?' : 'New here?'; $('switchMode').textContent = value ? 'Sign in' : 'Create Account'; $('switchMode').hidden = false;
    $('forgotLink').hidden = value; $('authDivider').hidden = value; $('googleLogin').hidden = value;
  };
  function showVerification(email) {
    verificationEmail = email; $('verificationEmail').textContent = email; form.elements.password.value = ''; form.elements.confirmPassword.value = ''; $('verificationPanel').hidden = false; form.hidden = true;
    $('authTitle').textContent = 'Verify your email'; $('authIntro').textContent = 'One quick check before you enter your private vault.';
    $('forgotLink').hidden = true; $('authDivider').hidden = true; $('googleLogin').hidden = true; $('switchPrompt').textContent = ''; $('switchMode').hidden = true;
    $('verificationCode').value = ''; clearError(); startResendTimer(60); $('verificationCode').focus();
  }
  function startResendTimer(seconds) {
    clearInterval(resendTimer); const button = $('resendCode'); let remaining = seconds; button.disabled = remaining > 0;
    const update = () => { button.textContent = remaining > 0 ? `Resend code in ${remaining}s` : 'Resend verification code'; button.disabled = remaining > 0; remaining--; if (remaining < 0) clearInterval(resendTimer); };
    update(); resendTimer = setInterval(update, 1000);
  }
  async function request(path, body) {
    const response = await fetch(`/api/auth/${path}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => ({})); if (!response.ok) { const error = new Error(data.message || 'Unable to complete this request.'); error.code = data.code; error.status = response.status; throw error; } return data;
  }
  $('switchMode').addEventListener('click', () => setMode(!registering));
  document.querySelectorAll('[data-password-toggle]').forEach(button => button.addEventListener('click', () => { const input = button.parentElement.querySelector('input'), visible = input.type === 'password'; input.type = visible ? 'text' : 'password'; button.textContent = visible ? 'Hide' : 'Show'; button.setAttribute('aria-label', `${visible ? 'Hide' : 'Show'} ${input.name === 'confirmPassword' ? 'confirmation ' : ''}password`); button.setAttribute('aria-pressed', String(visible)); input.focus(); }));
  $('backToLogin').addEventListener('click', () => { clearInterval(resendTimer); form.elements.email.value = ''; form.elements.password.value = ''; setMode(false); form.elements.email.focus(); });
  $('resendCode').addEventListener('click', async () => { const button = $('resendCode'); button.disabled = true; try { await request('resend-verification', { email: verificationEmail }); startResendTimer(60); showError('A new code has been sent.'); errorBox.classList.add('is-success'); } catch (error) { showError(error.message); button.disabled = false; } });
  setMode(new URLSearchParams(location.search).get('mode') === 'register');
  const authError = new URLSearchParams(location.search).get('authError');
  if (authError) { const messages = { 'google-config': 'Google sign-in is not configured yet. Use email and password or ask the administrator to add Google OAuth settings.', 'state': 'Google sign-in expired. Please try again.', 'cancelled': 'Google sign-in was cancelled.', 'exchange': 'Google could not complete sign-in. Please retry.', 'profile': 'Google profile could not be verified.', 'unverified': 'Google did not confirm this email address.', 'link-conflict': 'This email is linked to a different Google account.', 'suspended': 'This account is unavailable. Contact support.', google: 'Google sign-in could not be completed.' }; showError(messages[authError] || messages.google); }
  form.addEventListener('submit', async event => {
    event.preventDefault(); clearError(); if (!form.reportValidity()) return;
    const email = form.elements.email.value.trim().toLowerCase(), password = form.elements.password.value;
    if (registering && !/^[^\s@]+@gmail\.com$/.test(email)) return showError('Use a Gmail address to create a Document Manager account.');
    if (registering && password !== form.elements.confirmPassword.value) return showError('Your passwords do not match.');
    const button = form.querySelector('button[type=submit]'), old = button.innerHTML; button.disabled = true; button.textContent = registering ? 'Sending verification code…' : 'Signing in…';
    const payload = { email, password }; if (registering) payload.name = form.elements.name.value.trim();
    try {
      const result = await request(registering ? 'register' : 'login', payload);
      if (result.requiresVerification) { showVerification(result.email || email); showError(result.message); errorBox.classList.add('is-success'); return; }
      form.elements.password.value = '';
      location.replace('dashboard.html');
    } catch (error) {
      if (error.code === 'EMAIL_NOT_VERIFIED') { showVerification(email); showError('This account needs email verification. Resend a code if the earlier one expired.'); return; }
      if (error.code === 'ACCOUNT_EXISTS' && registering) { setMode(false); showError(error.message); form.elements.email.value = email; }
      else showError(error.message || 'Could not connect to the vault. Try again.');
    } finally { button.disabled = false; button.innerHTML = old; }
  });
  $('verificationForm').addEventListener('submit', async event => {
    event.preventDefault(); clearError(); if (!event.currentTarget.reportValidity()) return;
    const button = event.currentTarget.querySelector('button[type=submit]'), old = button.innerHTML; button.disabled = true; button.textContent = 'Verifying…';
    try { await request('verify-email', { email: verificationEmail, code: $('verificationCode').value.trim() }); location.replace('dashboard.html'); }
    catch (error) { showError(error.message); }
    finally { button.disabled = false; button.innerHTML = old; }
  });
  fetch('/api/auth/me', { credentials: 'same-origin' }).then(response => { if (response.ok) location.replace('dashboard.html'); }).catch(() => {});
})();
