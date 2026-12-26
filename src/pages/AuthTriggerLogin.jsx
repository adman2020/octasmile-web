import React, { useEffect } from 'react';
import Home from './Home';

// /login 展示与首页点击登录一致的身份验证弹窗
const AuthTriggerLogin = () => {
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('open-auth-modal', { detail: { tab: 'login' } }));
  }, []);
  return <Home />;
};

export default AuthTriggerLogin;
