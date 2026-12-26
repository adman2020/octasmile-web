/*
Copyright (C) 2025 Freetoken
SPDX-License-Identifier: AGPL-3.0-or-later
*/

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Form, Typography } from '@douyinfe/semi-ui';
import { API, showSuccess, showError } from '../../../../helpers';

const { Text } = Typography;

export default function CreateTokenModal({ visible, user, onOk, onCancel }) {
  const { t } = useTranslation();
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [formValues, setFormValues] = useState({
    name: '',
    remain_quota: 0,
    unlimited_quota: false,
    expired_time: -1,
    group: '',
  });

  const handleOk = async () => {
    if (!formValues.name.trim()) {
      showError(t('令牌名称不能为空'));
      return;
    }
    setConfirmLoading(true);
    try {
      const res = await API.post(`/api/user/${user.id}/token`, {
        name: formValues.name.trim(),
        remain_quota: formValues.unlimited_quota ? 0 : (formValues.remain_quota || 0) * 50000,
        unlimited_quota: formValues.unlimited_quota,
        expired_time: formValues.expired_time,
        group: formValues.group,
      });
      if (res.data.success) {
        showSuccess(t('令牌创建成功'));
        setFormValues({ name: '', remain_quota: 0, unlimited_quota: false, expired_time: -1, group: '' });
        if (onOk) onOk();
      } else {
        showError(res.data.message || t('创建失败'));
      }
    } catch (error) {
      showError(t('创建失败，请重试'));
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleCancel = () => {
    setFormValues({ name: '', remain_quota: 0, unlimited_quota: false, expired_time: -1, group: '' });
    if (onCancel) onCancel();
  };

  return (
    <Modal
      title={t('为用户创建令牌') + (user ? ` — ${user.username || user.display_name || user.email || ''}` : '')}
      visible={visible}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={confirmLoading}
      okText={t('创建')}
      cancelText={t('取消')}
      style={{ maxWidth: 520 }}
    >
      <Form layout='vertical' labelPosition='top'>
        <Form.Input
          field='name'
          label={t('令牌名称')}
          placeholder={t('例如：开发环境令牌')}
          initValue={formValues.name}
          onChange={(v) => setFormValues({ ...formValues, name: v || '' })}
          rules={[{ required: true, message: t('请输入令牌名称') }]}
        />
        <Form.InputNumber
          field='remain_quota'
          label={t('初始额度')}
          extraText={<Text type='secondary' size='small'>{t('设为0并使用无限额度开关来控制是否无限制。额度单位: $')}</Text>}
          initValue={formValues.remain_quota}
          onChange={(v) => setFormValues({ ...formValues, remain_quota: v || 0 })}
          disabled={formValues.unlimited_quota}
          min={0}
          style={{ width: '100%' }}
        />
        <Form.Switch
          field='unlimited_quota'
          label={t('无限额度')}
          initValue={formValues.unlimited_quota}
          onChange={(v) => setFormValues({ ...formValues, unlimited_quota: v })}
        />
        <Form.Input
          field='group'
          label={t('分组')}
          placeholder={t('默认分组')}
          initValue={formValues.group}
          onChange={(v) => setFormValues({ ...formValues, group: v || '' })}
        />
        <Form.DatePicker
          field='expired_time'
          label={t('过期时间')}
          placeholder={t('永不过期')}
          type='dateTime'
          initValue={formValues.expired_time === -1 ? null : formValues.expired_time}
          onChange={(v) => {
            if (!v) {
              setFormValues({ ...formValues, expired_time: -1 });
            } else {
              const ts = Math.floor(new Date(v.valueOf()).getTime() / 1000);
              setFormValues({ ...formValues, expired_time: ts });
            }
          }}
        />
      </Form>
      <div style={{ marginTop: 12, padding: '8px 12px', background: 'var(--semi-color-fill-0)', borderRadius: 6 }}>
        <Text type='secondary' size='small'>
          {t('创建令牌后，令牌密钥将仅在此处显示一次')}
        </Text>
      </div>
    </Modal>
  );
}
