'use strict';

const SteamUser = require('steam-user');

async function checkAccount(username, password) {
  return new Promise((resolve) => {
    const client = new SteamUser({ webCompatibilityMode: true });
    let resolved = false;

    const finish = (result) => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timeout);
      client.removeAllListeners();
      try { client.logOff(); } catch (e) {}
      resolve(result);
    };

    const timeout = setTimeout(() => finish({ status: 'timeout' }), 15000);

    client.on('loggedOn', () => finish({ status: 'works' }));
    client.on('steamGuard', () => finish({ status: '2fa' }));
    client.on('disconnected', (_eresult, msg) => {
      finish({ status: 'error', message: msg || 'Disconnected' });
    });

    client.on('error', (err) => {
      const msg = String(err.message || '');
      const msgLower = msg.toLowerCase();
      const eresult = err.eresult;

      const twoFactorResults = [
        SteamUser.EResult.AccountLoginDeniedNeedTwoFactor,
        SteamUser.EResult.AccountLogonDenied,
        SteamUser.EResult.AccountLoginDeniedThrottle,
      ].filter((x) => x !== undefined);

      if (
        twoFactorResults.includes(eresult) ||
        msgLower.includes('twofactor') ||
        msgLower.includes('two factor') ||
        msgLower.includes('two-factor') ||
        msgLower.includes('steamguard') ||
        msgLower.includes('steam guard') ||
        msgLower.includes('2fa') ||
        msgLower.includes('auth code') ||
        msgLower.includes('confirmation')
      ) {
        return finish({ status: '2fa' });
      }

      if (
        eresult === SteamUser.EResult.AlreadyLoggedInElsewhere ||
        msgLower.includes('alreadyloggedinelsewhere')
      ) {
        return finish({ status: 'already_logged_in' });
      }

      if (
        eresult === SteamUser.EResult.RateLimitExceeded ||
        msgLower.includes('ratelimit') ||
        msgLower.includes('rate limit')
      ) {
        return finish({ status: 'rate_limited' });
      }

      finish({ status: 'invalid', message: msg });
    });

    client.logOn({
      accountName: username,
      password: password,
      logonID: Math.floor(Math.random() * 999999),
    });
  });
}

module.exports = { checkAccount };