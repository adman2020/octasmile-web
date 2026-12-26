/*
Copyright (C) 2026 Freetoken

Floating customer service widget
*/
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, TextArea, Card, Modal } from '@douyinfe/semi-ui';
import { MessageCircle, X, Send, Mail, Phone } from 'lucide-react';
import { API, showError, showSuccess } from '../../helpers';

const CustomerServiceWidget = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('contact');
  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    company: '',
    email: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitInquiry = async () => {
    if (!inquiryForm.name.trim() || !inquiryForm.email.trim() || !inquiryForm.description.trim()) {
      showError(t('请填写必要信息'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await API.post('/api/business-inquiry', inquiryForm);
      const { success, message } = res.data;
      if (success) {
        showSuccess(t('提交成功，我们会尽快联系您'));
        setInquiryForm({ name: '', company: '', email: '', description: '' });
        setOpen(false);
      } else {
        showError(message || t('提交失败'));
      }
    } catch (err) {
      showError(t('提交失败'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating button */}
      <div
        onClick={() => setOpen(true)}
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          width: 52,
          height: 52,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 4px 20px rgba(14,165,233,0.4)',
          zIndex: 9999,
          transition: 'transform 0.2s, box-shadow 0.2s',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.transform = 'scale(1.1)';
          e.currentTarget.style.boxShadow = '0 6px 28px rgba(14,165,233,0.5)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 4px 20px rgba(14,165,233,0.4)';
        }}
      >
        <MessageCircle size={24} color='#fff' />
      </div>

      {/* Chat panel */}
      <Modal
        visible={open}
        onCancel={() => setOpen(false)}
        footer={null}
        closeIcon={<X size={18} />}
        style={{ position: 'fixed', bottom: 90, right: 24, top: 'auto', left: 'auto', margin: 0 }}
        bodyStyle={{ padding: 0 }}
        width={360}
      >
        <div style={{
          padding: '16px 20px',
          background: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
          borderRadius: '12px 12px 0 0',
        }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>{t('在线客服')}</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>
            {t('工作日 9:00-18:00 在线')}
          </div>
        </div>

        <div style={{ padding: 16 }}>
          {/* Tab switcher */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {[
              { key: 'contact', label: t('联系方式') },
              { key: 'inquiry', label: t('商务合作') },
            ].map(tab => (
              <div
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  padding: '8px 12px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                  border: activeTab === tab.key ? '2px solid #0ea5e9' : '1px solid #e2e8f0',
                  background: activeTab === tab.key ? '#0ea5e910' : '#fff',
                  color: activeTab === tab.key ? '#0ea5e9' : '#64748b',
                }}
              >
                {tab.label}
              </div>
            ))}
          </div>

          {activeTab === 'contact' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Card style={{ borderRadius: 10, border: '1px solid #e2e8f0' }} bodyStyle={{ padding: '12px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Mail size={18} color='#0ea5e9' />
                  <div>
                    <div style={{ fontSize: 12, color: '#94a3b8' }}>{t('邮箱')}</div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#334155' }}>adman19760125@gmail.com</div>
                  </div>
                </div>
              </Card>
              <Card style={{ borderRadius: 10, border: '1px solid #e2e8f0' }} bodyStyle={{ padding: '12px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Phone size={18} color='#10b981' />
                  <div>
                    <div style={{ fontSize: 12, color: '#94a3b8' }}>{t('电话')}</div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#334155' }}>400-888-8888</div>
                  </div>
                </div>
              </Card>
              <div style={{
                padding: '12px 16px',
                borderRadius: 10,
                background: '#f0f9ff',
                border: '1px solid #bae6fd',
                fontSize: 13,
                color: '#0369a1',
                lineHeight: 1.6,
              }}>
                {t('如需技术支持，请在控制台提交工单或发送邮件，我们会尽快回复。')}
              </div>
            </div>
          )}

          {activeTab === 'inquiry' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Input
                value={inquiryForm.name}
                onChange={v => setInquiryForm(prev => ({ ...prev, name: v }))}
                placeholder={t('姓名 *')}
                style={{ borderRadius: 8 }}
              />
              <Input
                value={inquiryForm.company}
                onChange={v => setInquiryForm(prev => ({ ...prev, company: v }))}
                placeholder={t('公司名称')}
                style={{ borderRadius: 8 }}
              />
              <Input
                value={inquiryForm.email}
                onChange={v => setInquiryForm(prev => ({ ...prev, email: v }))}
                placeholder={t('邮箱 *')}
                style={{ borderRadius: 8 }}
              />
              <TextArea
                value={inquiryForm.description}
                onChange={v => setInquiryForm(prev => ({ ...prev, description: v }))}
                placeholder={t('请描述您的需求 *')}
                rows={3}
                style={{ borderRadius: 8 }}
              />
              <Button
                theme='solid'
                block
                loading={submitting}
                onClick={handleSubmitInquiry}
                style={{
                  background: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
                  border: 'none',
                  borderRadius: 8,
                  fontWeight: 700,
                  height: 40,
                }}
              >
                {t('提交')}
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
};

export default CustomerServiceWidget;
