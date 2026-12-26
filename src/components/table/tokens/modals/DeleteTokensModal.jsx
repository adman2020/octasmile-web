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

import React, { useEffect, useState } from 'react';
import { Input, Modal, Typography } from '@douyinfe/semi-ui';

const DeleteTokensModal = ({
  visible,
  onCancel,
  onConfirm,
  selectedKeys,
  t,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const expectedText = 'DELETE';

  useEffect(() => {
    if (!visible) {
      setConfirmText('');
    }
  }, [visible]);

  const canDelete = confirmText.trim().toUpperCase() === expectedText;

  return (
    <Modal
      title={t('批量删除 API 密钥')}
      visible={visible}
      onCancel={onCancel}
      onOk={onConfirm}
      okButtonProps={{ disabled: !canDelete, type: 'danger' }}
      okText={t('确认删除')}
      cancelText={t('取消')}
      type='warning'
    >
      <div className='space-y-3'>
        <Typography.Text strong type='danger'>
          {t('此操作属于高危操作，删除后所选 API 密钥将立即失效且不可恢复。')}
        </Typography.Text>
        <div>
          {t('即将删除所选的 {{count}} 个 API 密钥。继续操作前，请在下方输入 DELETE。', {
            count: selectedKeys.length,
          })}
        </div>
        <Input
          value={confirmText}
          onChange={setConfirmText}
          placeholder='DELETE'
          autoComplete='off'
        />
      </div>
    </Modal>
  );
};

export default DeleteTokensModal;
