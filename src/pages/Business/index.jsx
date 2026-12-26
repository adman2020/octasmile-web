/*
Copyright (C) 2026 Freetoken

Business cooperation page
*/
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Input, TextArea, Button, Tag, Typography } from '@douyinfe/semi-ui';
import { Building2, Users, Rocket, Shield, Zap, Globe } from 'lucide-react';
import { API, showError, showSuccess } from '../../helpers';

const { Title, Text } = Typography;

const cooperationTypes = [
  {
    icon: <Zap size={28} />,
    title: 'API 分销合作',
    description: '成为 OctaSmile 的分销合作伙伴，享受专属折扣和返佣政策',
    color: '#0ea5e9',
    tags: ['高额返佣', '专属折扣', '技术支持'],
  },
  {
    icon: <Building2 size={28} />,
    title: '企业定制方案',
    description: '根据企业需求提供私有化部署、定制模型、专属通道等方案',
    color: '#8b5cf6',
    tags: ['私有化部署', '专属通道', 'SLA 保障'],
  },
  {
    icon: <Rocket size={28} />,
    title: '技术生态合作',
    description: '将 OctaSmile 集成到您的产品中，共同拓展 AI 应用生态',
    color: '#10b981',
    tags: ['SDK 集成', '联合推广', '生态共建'],
  },
  {
    icon: <Shield size={28} />,
    title: '安全合规合作',
    description: '提供内容安全审核、数据合规咨询等专业服务',
    color: '#f97316',
    tags: ['内容审核', '数据合规', '安全审计'],
  },
];

const BusinessCooperation = () => {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    cooperation_type: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.description.trim()) {
      showError(t('请填写必要信息'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await API.post('/api/business-inquiry', form);
      const { success, message } = res.data;
      if (success) {
        showSuccess(t('提交成功，我们的商务团队会在 24 小时内与您联系'));
        setForm({ name: '', company: '', email: '', phone: '', cooperation_type: '', description: '' });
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
    <div style={{ padding: '32px', maxWidth: 1100, margin: '60px auto 0' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.2em', color: '#0ea5e9', marginBottom: 8, textTransform: 'uppercase' }}>
          Business Cooperation
        </div>
        <Title heading={2} style={{ margin: '0 0 8px 0', color: '#0f172a' }}>
          {t('商务合作')}
        </Title>
        <Text style={{ fontSize: 16, color: '#64748b' }}>
          {t('携手 OctaSmile，共创 AI 生态新格局')}
        </Text>
      </div>

      {/* Cooperation Types */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 20, marginBottom: 40 }}>
        {cooperationTypes.map((item, i) => (
          <Card
            key={i}
            className='tm-glass-card'
            style={{
              borderRadius: 16,
              border: `1px solid ${item.color}30`,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            bodyStyle={{ padding: 20 }}
          >
            <div style={{
              width: 52, height: 52, borderRadius: 14,
              background: `${item.color}15`, border: `1px solid ${item.color}40`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: item.color, marginBottom: 14,
            }}>
              {item.icon}
            </div>
            <Title heading={6} style={{ margin: '0 0 8px 0', color: '#0f172a' }}>
              {t(item.title)}
            </Title>
            <Text style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>
              {t(item.description)}
            </Text>
            <div style={{ display: 'flex', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
              {item.tags.map(tag => (
                <Tag key={tag} size='small' style={{
                  background: `${item.color}10`, color: item.color,
                  border: `1px solid ${item.color}30`, borderRadius: 6,
                }}>
                  {t(tag)}
                </Tag>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* Inquiry Form */}
      <Card className='tm-glass-card' style={{ borderRadius: 16, border: '1px solid rgba(14,165,233,0.2)' }}>
        <Title heading={5} style={{ marginBottom: 20 }}>
          {t('提交合作意向')}
        </Title>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              {t('姓名')} <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <Input value={form.name} onChange={v => setForm(p => ({ ...p, name: v }))}
              placeholder={t('请输入姓名')} style={{ borderRadius: 10 }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              {t('公司名称')}
            </label>
            <Input value={form.company} onChange={v => setForm(p => ({ ...p, company: v }))}
              placeholder={t('请输入公司名称')} style={{ borderRadius: 10 }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              {t('邮箱')} <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <Input value={form.email} onChange={v => setForm(p => ({ ...p, email: v }))}
              placeholder={t('请输入邮箱')} style={{ borderRadius: 10 }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14, color: '#334155' }}>
              {t('联系电话')}
            </label>
            <Input value={form.phone} onChange={v => setForm(p => ({ ...p, phone: v }))}
              placeholder={t('请输入联系电话')} style={{ borderRadius: 10 }} />
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14, color: '#334155' }}>
            {t('合作需求描述')} <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <TextArea value={form.description} onChange={v => setForm(p => ({ ...p, description: v }))}
            placeholder={t('请描述您的合作需求和期望...')}
            rows={4} style={{ borderRadius: 10 }} maxLength={2000} />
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
            marginTop: 20,
          }}
          block
        >
          {t('提交合作意向')}
        </Button>
      </Card>
    </div>
  );
};

export default BusinessCooperation;
