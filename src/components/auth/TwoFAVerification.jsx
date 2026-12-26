import { API, showError, showSuccess } from '../../helpers';
import {
  Button,
  Card,
  Divider,
  Form,
  Typography,
} from '@douyinfe/semi-ui';
import { QRCodeSVG } from 'qrcode.react';
import React, { useState } from 'react';

import { useTranslation } from 'react-i18next';

const { Title, Text, Paragraph } = Typography;

const TwoFAVerification = ({ onSuccess, onBack, isModal = false, setupData = null }) => {

  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');

  const isFirstTimeSetup = Boolean(setupData?.need_setup_2fa);

  const copyText = async (text, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      showSuccess(msg);
    } catch {
      showError(t('复制失败，请手动复制'));
    }
  };

  const handleSubmit = async () => {
    const clean = String(verificationCode || '').trim();
    if (!clean) {
      showError(t('请输入数字口令'));
      return;
    }
    if (!isFirstTimeSetup && useBackupCode) {
      if (clean.replace(/-/g, '').length !== 8) {
        showError(t('备用码必须是8位'));
        return;
      }
    } else if (!/^\d{6}$/.test(clean.replace(/\s+/g, ''))) {
      showError(t('数字口令必须是6位数字'));
      return;
    }

    setLoading(true);
    try {
      const res = await API.post('/api/user/login/2fa', {
        code: clean,
      });

      if (res.data.success) {
        showSuccess(isFirstTimeSetup ? t('数字口令绑定成功，欢迎回来！') : t('验证成功，欢迎回来！'));
        localStorage.setItem('user', JSON.stringify(res.data.data));
        if (onSuccess) {
          onSuccess(res.data.data);
        }
      } else {
        showError(res.data.message || t('数字口令验证失败'));
      }
    } catch (error) {
      showError(t('验证失败，请重试'));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  const renderSetupQR = () => {
    if (!isFirstTimeSetup) return null;
    return (
      <div className='space-y-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4 dark:border-blue-800 dark:bg-blue-950/30'>
        <Paragraph className='!mb-1 text-sm text-gray-700 dark:text-gray-200'>
          {t('首次登录需绑定数字口令')}：{t('请使用')} <strong>Google Authenticator</strong>、<strong>Microsoft Authenticator</strong> {t('或微信小程序')}「<strong>{t('腾讯身份验证器')}</strong>」{t('扫描下方二维码。')}
        </Paragraph>
        <div className='flex justify-center py-2'>
          <div className='rounded-xl bg-white p-3 shadow-sm border border-gray-200'>
            {setupData?.qr_code_image ? (
              <img
                src={setupData.qr_code_image}
                alt={t('数字口令绑定二维码')}
                className='h-44 w-44 block'
              />
            ) : setupData?.qr_code_data ? (
              <QRCodeSVG value={setupData.qr_code_data} size={176} />
            ) : null}
          </div>
        </div>
        {setupData?.secret && (
          <div className='flex items-center justify-between gap-2 rounded-lg bg-white/90 px-3 py-2 text-xs border border-gray-200 dark:bg-gray-800 dark:border-gray-700'>
            <div className='truncate'>
              <span className='text-gray-500 mr-1'>{t('手动密钥：')}</span>
              <code className='font-mono font-semibold text-gray-800 dark:text-gray-100'>
                {setupData.secret}
              </code>
            </div>
            <Button
              size='small'
              theme='borderless'
              onClick={() => copyText(setupData.secret, t('密钥已复制'))}
            >
              {t('复制')}
            </Button>
          </div>
        )}
        {Array.isArray(setupData?.backup_codes) && setupData.backup_codes.length > 0 && (
          <div className='rounded-lg bg-amber-50/80 border border-amber-200 p-2.5 text-xs dark:bg-amber-950/30 dark:border-amber-800'>
            <div className='flex items-center justify-between mb-1'>
              <span className='font-medium text-amber-800 dark:text-amber-200'>
                {t('备用恢复码（请妥善保存）：')}
              </span>
              <Button
                size='small'
                theme='borderless'
                onClick={() => copyText(setupData.backup_codes.join('\n'), t('备用恢复码已复制'))}
              >
                {t('全部复制')}
              </Button>
            </div>
            <div className='grid grid-cols-2 gap-1 font-mono text-amber-900 dark:text-amber-100'>
              {setupData.backup_codes.map((c) => (
                <span key={c} className='bg-white/70 dark:bg-gray-800 rounded px-1.5 py-0.5 text-center'>
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const inner = (
    <div className='space-y-4'>
      {isFirstTimeSetup ? (
        renderSetupQR()
      ) : (
        <Paragraph className='text-gray-600 dark:text-gray-300'>
          {t('请打开手机身份验证器，输入当前显示的 6 位动态数字口令完成登录。')}
        </Paragraph>
      )}

      <Form onSubmit={handleSubmit}>
        <Form.Input
          field='code'
          label={!isFirstTimeSetup && useBackupCode ? t('备用恢复码') : t('6位数字口令')}
          placeholder={
            !isFirstTimeSetup && useBackupCode
              ? t('请输入8位备用恢复码')
              : t('请输入验证器显示的6位数字口令')
          }
          value={verificationCode}
          onChange={setVerificationCode}
          onKeyPress={handleKeyPress}
          size='large'
          maxLength={!isFirstTimeSetup && useBackupCode ? 10 : 6}
          style={{ marginBottom: 16 }}
          autoFocus
        />

        <Button
          htmlType='submit'
          type='primary'
          loading={loading}
          block
          size='large'
          style={{ marginBottom: 12 }}
        >
          {isFirstTimeSetup ? t('扫码完成，验证并登录') : t('验证并登录')}
        </Button>
      </Form>

      <Divider />

      <div style={{ textAlign: 'center' }}>
        {!isFirstTimeSetup && (
          <Button
            theme='borderless'
            type='tertiary'
            onClick={() => {
              setUseBackupCode(!useBackupCode);
              setVerificationCode('');
            }}
            style={{ marginRight: 16, color: '#1890ff', padding: 0 }}
          >
            {useBackupCode ? t('使用6位数字口令') : t('使用备用恢复码')}
          </Button>
        )}

        {onBack && (
          <Button
            theme='borderless'
            type='tertiary'
            onClick={onBack}
            style={{ color: '#1890ff', padding: 0 }}
          >
            {t('返回登录')}
          </Button>
        )}
      </div>

      <div className='bg-gray-50 dark:bg-gray-800 rounded-lg p-3'>
        <Text size='small' type='secondary'>
          <strong>{t('提示：')}</strong>
          <br />
          • {t('数字口令每 30 秒自动刷新一次')}
          <br />
          • {t('绑定后下次登录直接输入 6 位数字口令即可')}
          {!isFirstTimeSetup && (
            <>
              <br />• {t('无法获取口令时可使用备用恢复码（每个仅限使用一次）')}
            </>
          )}
        </Text>
      </div>
    </div>
  );

  if (isModal) {
    return inner;
  }

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '60vh',
      }}
    >
      <Card style={{ width: 440, padding: 24 }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <Title heading={3}>{isFirstTimeSetup ? t('数字口令扫码绑定') : t('数字口令验证')}</Title>
        </div>
        {inner}
      </Card>
    </div>
  );
};

export default TwoFAVerification;
