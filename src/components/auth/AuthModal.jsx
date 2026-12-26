/*
Copyright (C) 2025 Freetoken

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@Freetoken.com
*/

import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../../context/User';
import { StatusContext } from '../../context/Status';
import {
  API,
  getLogo,
  showError,
  showInfo,
  showSuccess,
  updateAPI,
  getSystemName,
  getOAuthProviderIcon,
  setUserData,
  onGitHubOAuthClicked,
  onDiscordOAuthClicked,
  onOIDCClicked,
  onLinuxDOOAuthClicked,
  onCustomOAuthClicked,
  prepareCredentialRequestOptions,
  buildAssertionResult,
  isPasskeySupported,
} from '../../helpers';
import Turnstile from 'react-turnstile';
import {
  Button,
  Checkbox,
  Divider,
  Form,
  Icon,
  Modal,
  Tabs,
} from '@douyinfe/semi-ui';
import Title from '@douyinfe/semi-ui/lib/es/typography/title';
import Text from '@douyinfe/semi-ui/lib/es/typography/text';
import TelegramLoginButton from 'react-telegram-login';
import {
  IconGithubLogo,
  IconMail,
  IconLock,
  IconKey,
  IconUser,
} from '@douyinfe/semi-icons';
import OIDCIcon from '../common/logo/OIDCIcon';
import WeChatIcon from '../common/logo/WeChatIcon';
import LinuxDoIcon from '../common/logo/LinuxDoIcon';
import TwoFAVerification from './TwoFAVerification';
import { useTranslation } from 'react-i18next';
import { SiDiscord } from 'react-icons/si';

const AuthModal = ({ visible, onClose, defaultTab = 'login', onLoginSuccess }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [userState, userDispatch] = useContext(UserContext);
  const [statusState] = useContext(StatusContext);

  const [loginInputs, setLoginInputs] = useState({ username: '', password: '', captcha_code: '', wechat_verification_code: '' });
  const [showEmailLogin, setShowEmailLogin] = useState(false);
  const [showTwoFA, setShowTwoFA] = useState(false);
  const [twoFASetupData, setTwoFASetupData] = useState(null);
  const [showWeChatModal, setShowWeChatModal] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [wechatLoading, setWechatLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [discordLoading, setDiscordLoading] = useState(false);
  const [oidcLoading, setOidcLoading] = useState(false);
  const [linuxdoLoading, setLinuxdoLoading] = useState(false);
  const [wechatCodeSubmitLoading, setWechatCodeSubmitLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [githubButtonState, setGithubButtonState] = useState('idle');
  const [githubButtonDisabled, setGithubButtonDisabled] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [hasUserAgreement, setHasUserAgreement] = useState(false);
  const [hasPrivacyPolicy, setHasPrivacyPolicy] = useState(false);
  const [customOAuthLoading, setCustomOAuthLoading] = useState({});
  const githubTimeoutRef = useRef(null);

  const [registerInputs, setRegisterInputs] = useState({ username: '', password: '', password2: '', email: '', verification_code: '', wechat_verification_code: '' });
  const [showEmailRegister, setShowEmailRegister] = useState(false);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [verificationCodeLoading, setVerificationCodeLoading] = useState(false);
  const [disableButton, setDisableButton] = useState(false);
  const [countdown, setCountdown] = useState(30);

  const [turnstileEnabled, setTurnstileEnabled] = useState(false);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [captcha, setCaptcha] = useState({ id: '', image: '' });
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [smsCountdown, setSmsCountdown] = useState(0);
  const [smsLoading, setSmsLoading] = useState(false);
  const [regSmsCountdown, setRegSmsCountdown] = useState(0);
  const [regSmsLoading, setRegSmsLoading] = useState(false);

  const logo = getLogo();
  const systemName = getSystemName();

  let affCode = new URLSearchParams(window.location.search).get('aff');
  if (affCode) localStorage.setItem('aff', affCode);

  const status = useMemo(() => {
    if (statusState?.status) return statusState.status;
    const saved = localStorage.getItem('status');
    if (!saved) return {};
    try { return JSON.parse(saved) || {}; } catch { return {}; }
  }, [statusState?.status]);

  const hasOAuthOptions = Boolean(
    status.github_oauth || status.discord_oauth || status.oidc_enabled ||
    status.wechat_login || status.linuxdo_oauth || status.telegram_oauth ||
    (status.custom_oauth_providers || []).length > 0
  );

  const showEmailVerification = !!status?.email_verification;

  useEffect(() => {
    if (visible) { setActiveTab(defaultTab); resetForms(); refreshCaptcha(); }
  }, [visible, defaultTab]);

  useEffect(() => {
    if (status?.turnstile_check) {
      setTurnstileEnabled(true);
      setTurnstileSiteKey(status.turnstile_site_key);
    }
    setHasUserAgreement(status?.user_agreement_enabled || false);
    setHasPrivacyPolicy(status?.privacy_policy_enabled || false);
  }, [status]);

  useEffect(() => {
    isPasskeySupported().then(setPasskeySupported).catch(() => setPasskeySupported(false));
    return () => { if (githubTimeoutRef.current) clearTimeout(githubTimeoutRef.current); };
  }, []);

  useEffect(() => {
    let interval = null;
    if (disableButton && countdown > 0) {
      interval = setInterval(() => setCountdown(c => c - 1), 1000);
    } else if (countdown === 0) {
      setDisableButton(false);
      setCountdown(30);
    }
    return () => clearInterval(interval);
  }, [disableButton, countdown]);

  const resetForms = () => {
    setLoginInputs({ username: '', password: '', captcha_code: '', wechat_verification_code: '' });
    setRegisterInputs({ username: '', password: '', password2: '', email: '', verification_code: '', wechat_verification_code: '' });
    setShowEmailLogin(false);
    setShowEmailRegister(false);
    setShowTwoFA(false);
    setTwoFASetupData(null);
    setShowWeChatModal(false);
    setAgreedToTerms(false);
  };

  const refreshCaptcha = async () => {
    setCaptchaLoading(true);
    try {
      const res = await API.get('/api/user/captcha', { skipErrorHandler: true });
      if (res.data?.success) {
        setCaptcha({ id: res.data.data?.captcha_id || '', image: res.data.data?.image || '' });
        setLoginInputs(prev => ({ ...prev, captcha_code: '' }));
      }
    } catch {
      showError(t('图形验证码加载失败，请刷新页面重试'));
    } finally {
      setCaptchaLoading(false);
    }
  };
  const sendLoginSmsCode = async () => {
    if (!loginInputs.phone || !/^1[3-9]\d{9}$/.test(loginInputs.phone)) {
      showInfo(t('请输入正确的中国大陆手机号')); return;
    }
    if (!loginInputs.captcha_code || !captcha.id) {
      showInfo(t('请先输入图形验证码')); return;
    }
    setSmsLoading(true);
    try {
      const res = await API.post('/api/user/sms/send', {
        phone: loginInputs.phone, captcha_id: captcha.id, captcha_code: loginInputs.captcha_code
      });
      if (res.data.success) {
        showSuccess(t('短信验证码已发送'));
        setSmsCountdown(60);
        const timer = setInterval(() => {
          setSmsCountdown(prev => { if (prev <= 1) { clearInterval(timer); return 0; } return prev - 1; });
        }, 1000);
      } else showError(res.data.message);
    } catch (e) { showError(t('发送失败：') + (e.response?.data?.message || t('请重试'))); }
    finally { setSmsLoading(false); }
  };

  const sendRegSmsCode = async () => {
    if (!registerInputs.phone || !/^1[3-9]\d{9}$/.test(registerInputs.phone)) {
      showInfo(t('请输入正确的中国大陆手机号')); return;
    }
    setRegSmsLoading(true);
    try {
      const res = await API.post('/api/user/sms/send', {
        phone: registerInputs.phone, captcha_id: captcha.id, captcha_code: loginInputs.captcha_code || ''
      });
      if (res.data.success) {
        showSuccess(t('短信验证码已发送'));
        setRegSmsCountdown(60);
        const timer = setInterval(() => {
          setRegSmsCountdown(prev => { if (prev <= 1) { clearInterval(timer); return 0; } return prev - 1; });
        }, 1000);
      } else showError(res.data.message);
    } catch (e) { showError(t('发送失败：') + (e.response?.data?.message || t('请重试'))); }
    finally { setRegSmsLoading(false); }
  };


  const handleLoginSuccess = (data) => {
    userDispatch({ type: 'login', payload: data });
    setUserData(data);
    updateAPI();
    showSuccess(t('登录成功！'));
    onClose();
    if (onLoginSuccess) onLoginSuccess(data);
  };

  const handleLoginSubmit = async () => {
    if ((hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms) {
      showInfo(t('请先阅读并同意用户协议和隐私政策')); return;
    }
    if (turnstileEnabled && turnstileToken === '') {
      showInfo(t('请稍后几秒重试，Turnstile 正在检查用户环境！')); return;
    }
    if (!loginInputs.captcha_code || !captcha.id) {
      showInfo(t('请输入图形验证码')); return;
    }
    setLoginLoading(true);
    try {
      if (loginInputs.username && loginInputs.password) {
        const res = await API.post(`/api/user/login?turnstile=${turnstileToken}`, {
          username: loginInputs.username,
          password: loginInputs.password,
          captcha_id: captcha.id,
          captcha_code: loginInputs.captcha_code,
        });
        const { success, message, data } = res.data;
        if (success) {
          if (data?.require_2fa) { setTwoFASetupData(data); setShowTwoFA(true); setLoginLoading(false); return; }
          if (loginInputs.username === 'root' && loginInputs.password === '123456') {
            Modal.error({ title: t('您正在使用默认密码！'), content: t('请立刻修改默认密码！'), centered: true });
          }
          handleLoginSuccess(data);
        } else { showError(message); refreshCaptcha(); }
      } else showError(t('请输入用户名和密码！'));
    } catch { showError(t('登录失败，请重试')); refreshCaptcha(); }
    finally { setLoginLoading(false); }
  };

  const onWeChatLoginClicked = () => {
    if ((hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms) { showInfo(t('请先阅读并同意用户协议和隐私政策')); return; }
    setWechatLoading(true); setShowWeChatModal(true); setWechatLoading(false);
  };

  const onSubmitWeChatCode = async () => {
    if (turnstileEnabled && turnstileToken === '') { showInfo(t('请稍后几秒重试，Turnstile 正在检查用户环境！')); return; }
    setWechatCodeSubmitLoading(true);
    try {
      const res = await API.get(`/api/oauth/wechat?code=${loginInputs.wechat_verification_code}`);
      const { success, message, data } = res.data;
      if (success) { handleLoginSuccess(data); setShowWeChatModal(false); }
      else showError(message);
    } catch { showError(t('登录失败，请重试')); }
    finally { setWechatCodeSubmitLoading(false); }
  };

  const onTelegramLoginClicked = async (response) => {
    if ((hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms) { showInfo(t('请先阅读并同意用户协议和隐私政策')); return; }
    const fields = ['id','first_name','last_name','username','photo_url','auth_date','hash','lang'];
    const params = {};
    fields.forEach(f => { if (response[f]) params[f] = response[f]; });
    try {
      const res = await API.get('/api/oauth/telegram/login', { params });
      const { success, message, data } = res.data;
      if (success) handleLoginSuccess(data); else showError(message);
    } catch { showError(t('登录失败，请重试')); }
  };

  const handlePasskeyLogin = async () => {
    if ((hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms) { showInfo(t('请先阅读并同意用户协议和隐私政策')); return; }
    if (!passkeySupported || !window.PublicKeyCredential) { showInfo(t('当前环境不支持 Passkey')); return; }
    setPasskeyLoading(true);
    try {
      const beginRes = await API.post('/api/user/passkey/login/begin');
      const { success, message, data } = beginRes.data;
      if (!success) { showError(message || t('无法发起 Passkey 登录')); return; }
      const opts = prepareCredentialRequestOptions(data?.options || data?.publicKey || data);
      const assertion = await navigator.credentials.get({ publicKey: opts });
      const payload = buildAssertionResult(assertion);
      if (!payload) { showError(t('Passkey 验证失败')); return; }
      const finishRes = await API.post('/api/user/passkey/login/finish', payload);
      if (finishRes.data.success) handleLoginSuccess(finishRes.data);
      else showError(finishRes.data.message || t('Passkey 登录失败'));
    } catch (e) { if (e?.name !== 'AbortError') showError(t('Passkey 登录失败')); }
    finally { setPasskeyLoading(false); }
  };

  const handleGitHubClick = () => {
    if ((hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms) { showInfo(t('请先阅读并同意用户协议和隐私政策')); return; }
    if (githubButtonDisabled) return;
    setGithubLoading(true); setGithubButtonDisabled(true); setGithubButtonState('redirecting');
    if (githubTimeoutRef.current) clearTimeout(githubTimeoutRef.current);
    githubTimeoutRef.current = setTimeout(() => {
      setGithubLoading(false); setGithubButtonState('timeout'); setGithubButtonDisabled(true);
    }, 20000);
    try { onGitHubOAuthClicked(status.github_client_id, { shouldLogout: true }); }
    finally { setTimeout(() => setGithubLoading(false), 3000); }
  };

  const handleDiscordClick = () => {
    if ((hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms) { showInfo(t('请先阅读并同意用户协议和隐私政策')); return; }
    setDiscordLoading(true);
    try { onDiscordOAuthClicked(status.discord_client_id, { shouldLogout: true }); }
    finally { setTimeout(() => setDiscordLoading(false), 3000); }
  };

  const handleOIDCClick = () => {
    if ((hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms) { showInfo(t('请先阅读并同意用户协议和隐私政策')); return; }
    setOidcLoading(true);
    try { onOIDCClicked(status.oidc_authorization_endpoint, status.oidc_client_id, false, { shouldLogout: true }); }
    finally { setTimeout(() => setOidcLoading(false), 3000); }
  };

  const handleLinuxDOClick = () => {
    if ((hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms) { showInfo(t('请先阅读并同意用户协议和隐私政策')); return; }
    setLinuxdoLoading(true);
    try { onLinuxDOOAuthClicked(status.linuxdo_client_id, { shouldLogout: true }); }
    finally { setTimeout(() => setLinuxdoLoading(false), 3000); }
  };

  const handleCustomOAuthClick = (provider) => {
    if ((hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms) { showInfo(t('请先阅读并同意用户协议和隐私政策')); return; }
    setCustomOAuthLoading(prev => ({ ...prev, [provider.slug]: true }));
    onCustomOAuthClicked(provider, { shouldLogout: true });
    setTimeout(() => setCustomOAuthLoading(prev => ({ ...prev, [provider.slug]: false })), 3000);
  };

  const handle2FASuccess = (data) => { handleLoginSuccess(data); };
  const handleBackToLogin = () => { setShowTwoFA(false); setTwoFASetupData(null); setLoginInputs({ username: '', password: '', captcha_code: '', wechat_verification_code: '' }); refreshCaptcha(); };

  const handleRegisterSubmit = async () => {
    if (registerInputs.password.length < 8) { showInfo(t('密码长度不得小于 8 位！')); return; }
    if (registerInputs.password !== registerInputs.password2) { showInfo(t('两次输入的密码不一致')); return; }
    if (turnstileEnabled && turnstileToken === '') { showInfo(t('请稍后几秒重试，Turnstile 正在检查用户环境！')); return; }
    setRegisterLoading(true);
    try {
      const aff = affCode || localStorage.getItem('aff');
      const res = await API.post(`/api/user/register?turnstile=${turnstileToken}`, { ...registerInputs, aff_code: aff });
      const { success, message } = res.data;
      if (success) { showSuccess(t('注册成功！请登录')); setActiveTab('login'); resetForms(); }
      else showError(message);
    } catch { showError(t('注册失败，请重试')); }
    finally { setRegisterLoading(false); }
  };

  const sendVerificationCode = async () => {
    if (!registerInputs.email) return;
    if (turnstileEnabled && turnstileToken === '') { showInfo(t('请稍后几秒重试，Turnstile 正在检查用户环境！')); return; }
    setVerificationCodeLoading(true);
    try {
      const res = await API.get(`/api/verification?email=${encodeURIComponent(registerInputs.email)}&turnstile=${turnstileToken}`);
      if (res.data.success) { showSuccess(t('验证码发送成功，请检查邮箱！')); setDisableButton(true); }
      else showError(res.data.message);
    } catch { showError(t('发送验证码失败，请重试')); }
    finally { setVerificationCodeLoading(false); }
  };

  const renderOAuthButtons = (mode = 'login') => {
    const isLogin = mode === 'login';
    return (
      <div className="space-y-2 sm:space-y-3">
        {status.wechat_login && (
          <Button theme="outline" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            type="tertiary" icon={<Icon svg={<WeChatIcon />} style={{ color: '#07C160' }} />}
            onClick={() => isLogin ? onWeChatLoginClicked() : null} loading={isLogin ? wechatLoading : false}>
            <span className="ml-2 text-sm">{t(isLogin ? t('使用 微信 继续') : t('使用 微信 注册'))}</span>
          </Button>
        )}
        {status.github_oauth && (
          <Button theme="outline" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            type="tertiary" icon={<IconGithubLogo size="large" />}
            onClick={handleGitHubClick} loading={githubLoading} disabled={githubButtonDisabled}>
            <span className="ml-2 text-sm">{t(githubButtonState === 'idle' ? t('使用 GitHub 继续') : githubButtonState === 'redirecting' ? t('正在跳转 GitHub...') : t('请求超时，请重试'))}</span>
          </Button>
        )}
        {status.discord_oauth && (
          <Button theme="outline" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            type="tertiary" icon={<SiDiscord style={{ color: '#5865F2', width: '18px', height: '18px' }} />}
            onClick={handleDiscordClick} loading={discordLoading}>
            <span className="ml-2 text-sm">{t(isLogin ? t('使用 Discord 继续') : t('使用 Discord 注册'))}</span>
          </Button>
        )}
        {status.oidc_enabled && (
          <Button theme="outline" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            type="tertiary" icon={<OIDCIcon style={{ color: '#1877F2' }} />}
            onClick={handleOIDCClick} loading={oidcLoading}>
            <span className="ml-2 text-sm">{t(isLogin ? t('使用 OIDC 继续') : t('使用 OIDC 注册'))}</span>
          </Button>
        )}
        {status.linuxdo_oauth && (
          <Button theme="outline" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            type="tertiary" icon={<LinuxDoIcon style={{ color: '#E95420', width: '18px', height: '18px' }} />}
            onClick={handleLinuxDOClick} loading={linuxdoLoading}>
            <span className="ml-2 text-sm">{t(isLogin ? t('使用 LinuxDO 继续') : t('使用 LinuxDO 注册'))}</span>
          </Button>
        )}
        {status.custom_oauth_providers && status.custom_oauth_providers.map((provider) => (
          <Button key={provider.slug} theme="outline" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            type="tertiary" icon={getOAuthProviderIcon(provider.icon || '', 18)}
            onClick={() => handleCustomOAuthClick(provider)} loading={customOAuthLoading[provider.slug]}>
            <span className="ml-2 text-sm">{t('使用 {{name}} 继续', { name: provider.name })}</span>
          </Button>
        ))}
        {status.telegram_oauth && (
          <div className="flex justify-center my-2">
            <TelegramLoginButton dataOnauth={onTelegramLoginClicked} botName={status.telegram_bot_name} />
          </div>
        )}
        {isLogin && status.passkey_login && passkeySupported && (
          <Button theme="outline" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            type="tertiary" icon={<IconKey size="large" />}
            onClick={handlePasskeyLogin} loading={passkeyLoading}>
            <span className="ml-2 text-sm">{t('使用 Passkey 登录')}</span>
          </Button>
        )}
      </div>
    );
  };

  const renderLoginForm = () => (
    <div className="space-y-4">
      {!showEmailLogin && hasOAuthOptions && (
        <>
          {renderOAuthButtons('login')}
          <Divider margin="12px" align="center">{t('或')}</Divider>
          <Button theme="solid" type="primary" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl bg-black text-white hover:bg-gray-800 transition-colors"
            icon={<IconMail size="large" />} onClick={() => setShowEmailLogin(true)}>
            <span className="ml-2 text-sm">{t('使用 邮箱或用户名 登录')}</span>
          </Button>
        </>
      )}
      {(showEmailLogin || !hasOAuthOptions) && (
        <>
          {status.passkey_login && passkeySupported && (
            <Button theme="outline" type="tertiary" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl border border-gray-200 dark:border-gray-600 mb-3"
              icon={<IconKey size="large" />} onClick={handlePasskeyLogin} loading={passkeyLoading}>
              <span className="ml-2 text-sm">{t('使用 Passkey 登录')}</span>
            </Button>
          )}
          <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs leading-5 text-sky-700 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-200">
            {t('安全登录保护：连续 5 次密码错误将锁定账号 10 分钟；登录需完成图形验证码与数字口令扫码验证。')}
          </div>
          <Form className="space-y-3">
            <Form.Input field="username" label={t('用户名或邮箱')} placeholder={t('请输入用户名或邮箱')}
              prefix={<IconMail />} onChange={(v) => setLoginInputs(prev => ({ ...prev, username: v }))} />
            <Form.Input field="password" label={t('密码')} placeholder={t('请输入密码')} mode="password"
              prefix={<IconLock />} onChange={(v) => setLoginInputs(prev => ({ ...prev, password: v }))} />
            <div className="flex items-end gap-3">
              <Form.Input className="flex-1" field="captcha_code" label={t('图形验证码')} placeholder={t('输入右侧验证码')}
                prefix={<IconKey />} value={loginInputs.captcha_code}
                onChange={(v) => setLoginInputs(prev => ({ ...prev, captcha_code: String(v || '').toUpperCase() }))} />
              <button type="button" onClick={refreshCaptcha} className="mb-1 h-10 min-w-[128px] overflow-hidden rounded-xl border border-sky-200 bg-sky-50 text-xs text-sky-700 shadow-sm disabled:opacity-60" disabled={captchaLoading} title={t('点击刷新验证码')}>
                {captcha.image ? <img src={captcha.image} alt={t('图形验证码')} className="h-full w-full object-cover" /> : t('刷新验证码')}
              </button>
            </div>
            {(hasUserAgreement || hasPrivacyPolicy) && (
              <Checkbox checked={agreedToTerms} onChange={(e) => setAgreedToTerms(e.target.checked)}>
                <Text size="small">
                  {t('我已阅读并同意')}
                  {hasUserAgreement && <a href="/user-agreement" target="_blank" className="text-blue-500 mx-1">{t('用户协议')}</a>}
                  {hasUserAgreement && hasPrivacyPolicy && t('和')}
                  {hasPrivacyPolicy && <a href="/privacy-policy" target="_blank" className="text-blue-500 mx-1">{t('隐私政策')}</a>}
                </Text>
              </Checkbox>
            )}
            <Button theme="solid" className="w-full !rounded-xl" type="primary" onClick={handleLoginSubmit}
              loading={loginLoading} disabled={(hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms}>
              {t('登录')}
            </Button>
          </Form>
          {hasOAuthOptions && (
            <Button theme="borderless" type="tertiary" className="w-full !rounded-xl mt-2" onClick={() => setShowEmailLogin(false)}>
              {t('其他登录选项')}
            </Button>
          )}
        </>
      )}
    </div>
  );

  const renderRegisterForm = () => (
    <div className="space-y-4">
      {!showEmailRegister && hasOAuthOptions && (
        <>
          {renderOAuthButtons('register')}
          <Divider margin="12px" align="center">{t('或')}</Divider>
          <Button theme="solid" type="primary" className="w-full h-10 sm:h-11 flex items-center justify-center !rounded-xl bg-black text-white hover:bg-gray-800 transition-colors"
            icon={<IconMail size="large" />} onClick={() => setShowEmailRegister(true)}>
            <span className="ml-2 text-sm">{t('使用 用户名 注册')}</span>
          </Button>
        </>
      )}
      {(showEmailRegister || !hasOAuthOptions) && (
        <Form className="space-y-3">
          <Form.Input field="username" label={t('用户名')} placeholder={t('请输入用户名')}
            prefix={<IconUser />} onChange={(v) => setRegisterInputs(prev => ({ ...prev, username: v }))} />
          <Form.Input field="password" label={t('密码')} placeholder={t('输入密码，最短 8 位')} mode="password"
            prefix={<IconLock />} onChange={(v) => setRegisterInputs(prev => ({ ...prev, password: v }))} />
          <Form.Input field="password2" label={t('确认密码')} placeholder={t('确认密码')} mode="password"
            prefix={<IconLock />} onChange={(v) => setRegisterInputs(prev => ({ ...prev, password2: v }))} />
          {showEmailVerification && (
            <>
              <Form.Input field="email" label={t('邮箱')} placeholder={t('输入邮箱地址')} type="email"
                prefix={<IconMail />}
                suffix={<Button onClick={sendVerificationCode} loading={verificationCodeLoading} disabled={disableButton || verificationCodeLoading}>
                  {disableButton ? `${t('重新发送')} (${countdown})` : t('获取验证码')}
                </Button>}
                onChange={(v) => setRegisterInputs(prev => ({ ...prev, email: v }))} />
              <Form.Input field="verification_code" label={t('验证码')} placeholder={t('输入验证码')}
                prefix={<IconKey />} onChange={(v) => setRegisterInputs(prev => ({ ...prev, verification_code: v }))} />
            </>
          )}
          {(hasUserAgreement || hasPrivacyPolicy) && (
            <Checkbox checked={agreedToTerms} onChange={(e) => setAgreedToTerms(e.target.checked)}>
              <Text size="small">
                {t('我已阅读并同意')}
                {hasUserAgreement && <a href="/user-agreement" target="_blank" className="text-blue-500 mx-1">{t('用户协议')}</a>}
                {hasUserAgreement && hasPrivacyPolicy && t('和')}
                {hasPrivacyPolicy && <a href="/privacy-policy" target="_blank" className="text-blue-500 mx-1">{t('隐私政策')}</a>}
              </Text>
            </Checkbox>
          )}
          <Button theme="solid" className="w-full !rounded-xl" type="primary" onClick={handleRegisterSubmit}
            loading={registerLoading} disabled={(hasUserAgreement || hasPrivacyPolicy) && !agreedToTerms}>
            {t('注册')}
          </Button>
          {hasOAuthOptions && (
            <Button theme="borderless" type="tertiary" className="w-full !rounded-xl mt-2" onClick={() => setShowEmailRegister(false)}>
              {t('其他注册选项')}
            </Button>
          )}
        </Form>
      )}
    </div>
  );

  return (
    <>
      <Modal
        visible={visible}
        onCancel={onClose}
        closable
        maskClosable
        width={460}
        centered
        bodyStyle={{ padding: '28px 24px' }}
        footer={null}
        className="auth-modal-responsive"
      >
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Title heading={3} className="!mb-0 text-xl sm:text-2xl">{systemName}</Title>
          </div>
        </div>

        {!status.self_use_mode_enabled ? (
          <Tabs activeKey={activeTab} onChange={(key) => setActiveTab(key)} type="line" className="w-full">
            <Tabs.TabPane tab={<span className="text-base font-medium">{t('登录')}</span>} itemKey="login">
              <div className="py-3">{renderLoginForm()}</div>
            </Tabs.TabPane>
            <Tabs.TabPane tab={<span className="text-base font-medium">{t('注册')}</span>} itemKey="register">
              <div className="py-3">{renderRegisterForm()}</div>
            </Tabs.TabPane>
          </Tabs>
        ) : (
          <div className="py-3">{renderLoginForm()}</div>
        )}

        {turnstileEnabled && (
          <div className="flex justify-center mt-4">
            <Turnstile sitekey={turnstileSiteKey} onVerify={(token) => setTurnstileToken(token)} />
          </div>
        )}
      </Modal>

      {/* WeChat Modal */}
      <Modal title={t('微信扫码登录')} visible={showWeChatModal} maskClosable
        onOk={onSubmitWeChatCode} onCancel={() => setShowWeChatModal(false)}
        okText={t('登录')} centered okButtonProps={{ loading: wechatCodeSubmitLoading }}>
        <div className="flex flex-col items-center">
          {status.wechat_qrcode && <img src={status.wechat_qrcode} alt={t("二维码")} className="mb-4" />}
        </div>
        <div className="text-center mb-4">
          <p className="text-sm">{t('微信扫码关注公众号，输入「验证码」获取验证码（三分钟内有效）')}</p>
        </div>
        <Form>
          <Form.Input field="wechat_verification_code" placeholder={t('验证码')} label={t('验证码')}
            value={loginInputs.wechat_verification_code}
            onChange={(v) => setLoginInputs(prev => ({ ...prev, wechat_verification_code: v }))} />
        </Form>
      </Modal>

      {/* 2FA Modal */}
      <Modal
        title={
          <div className="flex items-center">
            <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center mr-3">
              <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6 8a2 2 0 11-4 0 2 2 0 014 0zM8 7a1 1 0 100 2h8a1 1 0 100-2H8zM6 14a2 2 0 11-4 0 2 2 0 014 0zM8 13a1 1 0 100 2h8a1 1 0 100-2H8z" clipRule="evenodd" />
              </svg>
            </div>
            {twoFASetupData?.need_setup_2fa ? t('数字口令扫码绑定') : t('数字口令验证')}
          </div>
        }
        visible={showTwoFA} onCancel={handleBackToLogin} footer={null} width={450} centered
      >
        <TwoFAVerification onSuccess={handle2FASuccess} onBack={handleBackToLogin} isModal={true} setupData={twoFASetupData} />
      </Modal>
    </>
  );
};

export default AuthModal;
