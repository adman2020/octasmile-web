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

import React, { lazy, Suspense, useContext, useMemo } from 'react';
import { Route, Routes, useLocation, useParams } from 'react-router-dom';
import Loading from './components/common/ui/Loading';
import { AuthRedirect, PrivateRoute, AdminRoute } from './helpers';
import { StatusContext } from './context/Status';
import SetupCheck from './components/layout/SetupCheck';

// Lazy load ALL route-level components (only Home was lazy before)
const Home = lazy(() => import('./pages/Home'));
const AuthTriggerLogin = lazy(() => import('./pages/AuthTriggerLogin'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const About = lazy(() => import('./pages/About'));
const UserAgreement = lazy(() => import('./pages/UserAgreement'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const User = lazy(() => import('./pages/User'));
const RegisterForm = lazy(() => import('./components/auth/RegisterForm'));
const LoginForm = lazy(() => import('./components/auth/LoginForm'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Forbidden = lazy(() => import('./pages/Forbidden'));
const Setting = lazy(() => import('./pages/Setting'));
const PasswordResetForm = lazy(() => import('./components/auth/PasswordResetForm'));
const PasswordResetConfirm = lazy(() => import('./components/auth/PasswordResetConfirm'));
const Channel = lazy(() => import('./pages/Channel'));
const Token = lazy(() => import('./pages/Token'));
const Redemption = lazy(() => import('./pages/Redemption'));
const TopUp = lazy(() => import('./pages/TopUp'));
const Log = lazy(() => import('./pages/Log'));
const Billing = lazy(() => import('./pages/Billing'));
const BillingDetail = lazy(() => import('./pages/BillingDetail'));
const Recharge = lazy(() => import('./pages/Recharge'));
const Chat = lazy(() => import('./pages/Chat'));
const Chat2Link = lazy(() => import('./pages/Chat2Link'));
const Midjourney = lazy(() => import('./pages/Midjourney'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Task = lazy(() => import('./pages/Task'));
const ModelPage = lazy(() => import('./pages/Model'));
const ModelDeploymentPage = lazy(() => import('./pages/ModelDeployment'));
const Playground = lazy(() => import('./pages/Playground'));
const Subscription = lazy(() => import('./pages/Subscription'));
const CostAnalysis = lazy(() => import('./pages/CostAnalysis'));
const CostPricing = lazy(() => import('./pages/CostPricing'));
const Reconciliation = lazy(() => import('./pages/Reconciliation'));
const AdminToken = lazy(() => import('./pages/AdminToken'));
const ModelSquare = lazy(() => import('./pages/ModelSquare'));
const AIVideoAssistant = lazy(() => import('./pages/AIVideoAssistant'));
const OAuth2Callback = lazy(() => import('./components/auth/OAuth2Callback'));
const PersonalSetting = lazy(() => import('./components/settings/PersonalSetting'));
const Setup = lazy(() => import('./pages/Setup'));
const AgentsCenter = lazy(() => import('./pages/Agents'));
const AgentPage = lazy(() => import('./pages/Agents/AgentPage'));
const BusinessCooperation = lazy(() => import('./pages/Business'));
import CustomerServiceWidget from './components/common/CustomerServiceWidget';
import AuthModal from './components/auth/AuthModal';

function DynamicOAuth2Callback() {
  const { provider } = useParams();
  return <OAuth2Callback type={provider} />;
}

function App() {
  const location = useLocation();
  const [statusState] = useContext(StatusContext);
  const [authModalVisible, setAuthModalVisible] = React.useState(false);
  const [authModalTab, setAuthModalTab] = React.useState('login');
  const [authModalRedirect, setAuthModalRedirect] = React.useState('/console');

  React.useEffect(() => {
    const handler = (e) => {
      setAuthModalTab(e.detail?.tab || 'login');
      setAuthModalRedirect(e.detail?.redirectAfterLogin || '/console');
      setAuthModalVisible(true);
    };
    window.addEventListener('open-auth-modal', handler);
    // Also handle ?auth=login query param
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth') === 'login') {
      const redirect = params.get('redirect') || '/console';
      setAuthModalRedirect(redirect);
      setAuthModalVisible(true);
    }
    return () => window.removeEventListener('open-auth-modal', handler);
  }, []);

  // 获取模型广场权限配置
  const pricingRequireAuth = useMemo(() => {
    const headerNavModulesConfig = statusState?.status?.HeaderNavModules;
    if (headerNavModulesConfig) {
      try {
        const modules = JSON.parse(headerNavModulesConfig);

        // 处理向后兼容性：如果pricing是boolean，默认不需要登录
        if (typeof modules.pricing === 'boolean') {
          return false; // 默认不需要登录鉴权
        }

        // 如果是对象格式，使用requireAuth配置
        return modules.pricing?.requireAuth === true;
      } catch (error) {
        console.error('解析顶栏模块配置失败:', error);
        return false; // 默认不需要登录
      }
    }
    return false; // 默认不需要登录
  }, [statusState?.status?.HeaderNavModules]);

  const withSuspense = (node) => (
    <Suspense fallback={<Loading></Loading>} key={location.pathname}>
      {node}
    </Suspense>
  );

  return (
    <SetupCheck>
      <Routes>
        <Route
          path='/'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <Home />
            </Suspense>
          }
        />
        <Route
          path='/setup'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <Setup />
            </Suspense>
          }
        />
        <Route path='/forbidden' element={withSuspense(<Forbidden />)} />
        <Route
          path='/console/models'
          element={
            <AdminRoute>
              {withSuspense(<ModelPage />)}
            </AdminRoute>
          }
        />
        <Route
          path='/console/deployment'
          element={
            <AdminRoute>
              {withSuspense(<ModelDeploymentPage />)}
            </AdminRoute>
          }
        />
        <Route
          path='/console/subscription'
          element={
            <AdminRoute>
              {withSuspense(<Subscription />)}
            </AdminRoute>
          }
        />
        <Route
          path='/console/cost-analysis'
          element={
            <AdminRoute>
              {withSuspense(<CostAnalysis />)}
            </AdminRoute>
          }
        />
        <Route
          path='/console/cost-pricing'
          element={
            <AdminRoute>
              {withSuspense(<CostPricing />)}
            </AdminRoute>
          }
        />
        <Route
          path='/console/reconciliation'
          element={
            <AdminRoute>
              {withSuspense(<Reconciliation />)}
            </AdminRoute>
          }
        />
        <Route
          path='/console/admin-tokens'
          element={
            <AdminRoute>
              {withSuspense(<AdminToken />)}
            </AdminRoute>
          }
        />
        <Route
          path='/console/channel'
          element={
            <AdminRoute>
              {withSuspense(<Channel />)}
            </AdminRoute>
          }
        />
        <Route
          path='/console/token'
          element={
            <PrivateRoute>
              {withSuspense(<Token />)}
            </PrivateRoute>
          }
        />
        <Route
          path='/console/playground'
          element={
            <PrivateRoute>
              {withSuspense(<Playground />)}
            </PrivateRoute>
          }
        />
        <Route
          path='/console/video-assistant'
          element={
            <PrivateRoute>
              {withSuspense(<AIVideoAssistant />)}
            </PrivateRoute>
          }
        />
        <Route
          path='/console/redemption'
          element={
            <AdminRoute>
              {withSuspense(<Redemption />)}
            </AdminRoute>
          }
        />
        <Route
          path='/console/user'
          element={
            <AdminRoute>
              {withSuspense(<User />)}
            </AdminRoute>
          }
        />
        <Route
          path='/user/reset'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <PasswordResetConfirm />
            </Suspense>
          }
        />
        <Route
          path='/login'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <AuthRedirect>
                <AuthTriggerLogin />
              </AuthRedirect>
            </Suspense>
          }
        />
        <Route
          path='/register'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <AuthRedirect>
                <RegisterForm />
              </AuthRedirect>
            </Suspense>
          }
        />
        <Route
          path='/reset'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <PasswordResetForm />
            </Suspense>
          }
        />
        <Route
          path='/oauth/github'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <OAuth2Callback type='github'></OAuth2Callback>
            </Suspense>
          }
        />
        <Route
          path='/oauth/discord'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <OAuth2Callback type='discord'></OAuth2Callback>
            </Suspense>
          }
        />
        <Route
          path='/oauth/oidc'
          element={
            <Suspense fallback={<Loading></Loading>}>
              <OAuth2Callback type='oidc'></OAuth2Callback>
            </Suspense>
          }
        />
        <Route
          path='/oauth/linuxdo'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <OAuth2Callback type='linuxdo'></OAuth2Callback>
            </Suspense>
          }
        />
        <Route
          path='/oauth/:provider'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <DynamicOAuth2Callback />
            </Suspense>
          }
        />
        <Route
          path='/console/setting'
          element={
            <AdminRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <Setting />
              </Suspense>
            </AdminRoute>
          }
        />
        <Route
          path='/console/personal'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <PersonalSetting />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path='/console/topup'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <TopUp />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path='/console/billing'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <Billing />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path='/console/billing-detail'
          element={
            <PrivateRoute>
              {withSuspense(<BillingDetail />)}
            </PrivateRoute>
          }
        />
        <Route
          path='/console/recharge'
          element={
            <PrivateRoute>
              {withSuspense(<Recharge />)}
            </PrivateRoute>
          }
        />
        <Route
          path='/console/log'
          element={
            <PrivateRoute>
              {withSuspense(<Log />)}
            </PrivateRoute>
          }
        />
        <Route
          path='/console'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <Dashboard />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path='/console/midjourney'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <Midjourney />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path='/console/task'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <Task />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path='/console/agents'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <AgentsCenter />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path='/console/agents/:category'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <AgentPage />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path='/console/business'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <BusinessCooperation />
              </Suspense>
            </PrivateRoute>
          }
        />

        <Route
          path='/pricing'
          element={
            pricingRequireAuth ? (
              <PrivateRoute>
                <Suspense
                  fallback={<Loading></Loading>}
                  key={location.pathname}
                >
                  <Pricing />
                </Suspense>
              </PrivateRoute>
            ) : (
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <Pricing />
              </Suspense>
            )
          }
        />
        <Route
          path='/about'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <About />
            </Suspense>
          }
        />
        <Route
          path='/user-agreement'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <UserAgreement />
            </Suspense>
          }
        />
        <Route
          path='/privacy-policy'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <PrivacyPolicy />
            </Suspense>
          }
        />
        <Route
          path='/console/chat/:id?'
          element={
            <Suspense fallback={<Loading></Loading>} key={location.pathname}>
              <Chat />
            </Suspense>
          }
        />
        {/* 方便使用chat2link直接跳转聊天... */}
        <Route
          path='/chat2link'
          element={
            <PrivateRoute>
              <Suspense fallback={<Loading></Loading>} key={location.pathname}>
                <Chat2Link />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path='/console/model-square'
          element={withSuspense(<ModelSquare />)}
        />
        <Route path='*' element={withSuspense(<NotFound />)} />
      </Routes>
      <AuthModal
        visible={authModalVisible}
        onClose={() => setAuthModalVisible(false)}
        defaultTab={authModalTab}
        onLoginSuccess={() => {
          setAuthModalVisible(false);
          const redirect = authModalRedirect || '/console';
          if (redirect !== window.location.pathname) {
            window.location.href = redirect;
          } else {
            window.location.reload();
          }
        }}
      />
    </SetupCheck>
  );
}

export default App;
