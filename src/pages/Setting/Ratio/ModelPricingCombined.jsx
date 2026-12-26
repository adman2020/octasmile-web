import React, { useEffect, useState } from 'react';
import { Radio, RadioGroup } from '@douyinfe/semi-ui';
import { useTranslation } from 'react-i18next';
import ModelPricingEditor from './components/ModelPricingEditor';
import ModelRatioSettings from './ModelRatioSettings';
import { API } from '../../../helpers';

export default function ModelPricingCombined({ options, refresh }) {
  const { t } = useTranslation();
  const [editMode, setEditMode] = useState('visual');
  const [enabledModels, setEnabledModels] = useState([]);

  useEffect(() => {
    let active = true;
    API.get('/api/channel/models_enabled')
      .then((res) => {
        if (active && res?.data?.success && Array.isArray(res.data.data)) {
          setEnabledModels(res.data.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [options]);

  return (
    <div>
      <div style={{ marginTop: 12, marginBottom: 16 }}>
        <RadioGroup
          type='button'
          size='small'
          value={editMode}
          onChange={(e) => setEditMode(e.target.value)}
        >
          <Radio value='visual'>{t('可视化编辑')}</Radio>
          <Radio value='manual'>{t('手动编辑')}</Radio>
        </RadioGroup>
      </div>
      {editMode === 'visual' ? (
        <ModelPricingEditor
          options={options}
          refresh={refresh}
          extraModelNames={enabledModels}
        />
      ) : (
        <ModelRatioSettings options={options} refresh={refresh} />
      )}
    </div>
  );
}
