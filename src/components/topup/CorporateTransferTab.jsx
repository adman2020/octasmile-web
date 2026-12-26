/*

Copyright (C) 2026 Freetoken

Corporate transfer (对公打款) tab component

*/

import React, { useState } from 'react';

import { useTranslation } from 'react-i18next';

import {
  Card, Input, Button, Typography, Banner, Descriptions, Upload, Toast,
} from '@douyinfe/semi-ui';

import { Building2, Upload as UploadIcon, Info } from 'lucide-react';

import { API, showError, showSuccess } from '../../helpers';

const { Text, Title } = Typography;

const CorporateTransferTab = ({ t }) => {
  const [amount, setAmount] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const bankInfo = {
    name: '深圳睿合物联科技有限公司',
    taxId: '91440300MA5EFUYJ45',
    bank: '上海浦东发展银行深圳分行梅林支行',
    account: '79330078801700000993',
    bankCode: '310584000313',
    address: '深圳市福田区沙头街道新华社区新洲五街15号金沙花园11栋501',
    invoiceAddress: '深圳市龙华区和平路62号优鼎企创园C612室，黄小姐18688958637',
  };

  const handleSubmit = async () => {
    const amountNum = parseFloat(amount);

    if (!amountNum || amountNum < 100) {
      showError(t('对公打款最低金额为 100 元'));
      return;
    }

    if (!contactName.trim()) {
      showError(t('请输入联系人姓名'));
      return;
    }

    if (!contactInfo.trim()) {
      showError(t('请输入联系方式'));
      return;
    }

    setSubmitting(true);

    try {
      const res = await API.post('/api/corporate-topup', {
        amount: amountNum,
        contact_name: contactName,
        contact_info: contactInfo,
      });

      const { success, data, message } = res.data;

      if (success) {
        showSuccess(t('申请已提交，请完成打款后上传凭证'));
      } else {
        showError(message || t('申请失败'));
      }
    } catch (err) {
      showError(t('请求失败'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadProof = async (topupId) => {
    if (!proofUrl.trim()) {
      showError(t('请输入打款凭证链接'));
      return;
    }

    try {
      const res = await API.post(`/api/corporate-topup/${topupId}/proof`, {
        proof_url: proofUrl.trim(),
      });

      const { success, message } = res.data;

      if (success) {
        showSuccess(t('凭证已上传，等待审核'));
        setProofUrl('');
      } else {
        showError(message || t('上传失败'));
      }
    } catch (err) {
      showError(t('上传失败'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Bank Info Card */}
      <Card className='!rounded-xl' style={{ border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: '#0ea5e915', border: '1px solid #0ea5e940',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Building2 size={20} color='#0ea5e9' />
          </div>
          <div>
            <Title heading={6} style={{ margin: 0 }}>{t('对公账户信息')}</Title>
            <Text type='tertiary' style={{ fontSize: 12 }}>{t('请将款项转至以下账户')}</Text>
          </div>
        </div>

        <Descriptions
          data={[
            { key: t('账户名称'), value: bankInfo.name },
            { key: t('纳税人识别号'), value: (
              <Text copyable style={{ fontFamily: 'monospace' }}>{bankInfo.taxId}</Text>
            )},
            { key: t('开户银行'), value: bankInfo.bank },
            { key: t('账号'), value: (
              <Text copyable style={{ fontFamily: 'monospace', letterSpacing: 1 }}>
                {bankInfo.account}
              </Text>
            )},
            { key: t('行号'), value: (
              <Text copyable style={{ fontFamily: 'monospace' }}>{bankInfo.bankCode}</Text>
            )},
            { key: t('地址'), value: bankInfo.address },
            { key: t('发票收件地址'), value: bankInfo.invoiceAddress },
          ]}
          row
          style={{ marginBottom: 0 }}
        />
      </Card>

      {/* Notice */}
      <Banner
        type='info'
        icon={<Info size={16} />}
        description={
          <div>
            <div>{t('1. 对公打款最低金额 100 元，到账后系统自动充值额度')}</div>
            <div>{t('2. 打款时请备注您的注册手机号或用户ID')}</div>
            <div>{t('3. 工作日 9:00-18:00 审核处理，一般 1-2 小时到账')}</div>
          </div>
        }
        closeIcon={null}
        className='!rounded-xl'
      />

      {/* Submit Form */}
      <Card className='!rounded-xl' style={{ border: '1px solid #e2e8f0' }}>
        <Title heading={6} style={{ marginBottom: 16 }}>{t('提交打款信息')}</Title>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              {t('打款金额 (元)')} <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <Input
              value={amount}
              onChange={setAmount}
              placeholder={t('请输入打款金额，最低 100 元')}
              type='number'
              style={{ borderRadius: 10 }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              {t('联系人姓名')} <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <Input
              value={contactName}
              onChange={setContactName}
              placeholder={t('请输入联系人姓名')}
              style={{ borderRadius: 10 }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              {t('联系方式')} <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <Input
              value={contactInfo}
              onChange={setContactInfo}
              placeholder={t('手机号或邮箱')}
              style={{ borderRadius: 10 }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              {t('打款凭证链接')} <span style={{ fontWeight: 400, fontSize: 12, color: '#94a3b8' }}>({t('打款后上传')})</span>
            </label>
            <Input
              value={proofUrl}
              onChange={setProofUrl}
              placeholder={t('粘贴凭证截图链接，或打款后在此补充')}
              style={{ borderRadius: 10 }}
            />
          </div>

          <Button
            theme='solid'
            size='large'
            loading={submitting}
            onClick={handleSubmit}
            style={{
              background: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
              border: 'none',
              borderRadius: 10,
              fontWeight: 700,
              height: 44,
              marginTop: 4,
            }}
            block
          >
            {t('提交打款申请')}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default CorporateTransferTab;
