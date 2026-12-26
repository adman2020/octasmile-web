/*
Copyright (C) 2025 Freetoken
*/

import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Card, Table, Button, Typography, Space, Modal, Tag, Spin, Descriptions, Tabs, Select } from '@douyinfe/semi-ui';
import { Plus, Edit, Trash2, Save, Settings, DollarSign, Activity } from 'lucide-react';
import { API, isAdmin, showError } from '../../helpers';

const { Title, Text } = Typography;

const CostPricing = () => {

  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('models');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [pricingData, setPricingData] = useState([]);
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [modelName, setModelName] = useState('');
  const [pricingType, setPricingType] = useState('token_based');
  const [costPriceInput, setCostPriceInput] = useState(0);
  const [costPriceOutput, setCostPriceOutput] = useState(0);
  const [nonVideoInputCost, setNonVideoInputCost] = useState(0);
  const [videoInputCost, setVideoInputCost] = useState(0);
  const [cacheHitCost, setCacheHitCost] = useState(0);
  const [cacheMissCost, setCacheMissCost] = useState(0);
  const [explicitCacheCreateCost, setExplicitCacheCreateCost] = useState(0);
  const [explicitCacheHitCost, setExplicitCacheHitCost] = useState(0);
  const [fixedPrice, setFixedPrice] = useState(0);
  const fetchedRef = useRef(false);
  const adminMode = isAdmin();

  var selectedChannelObj = channels.find(function(ch) { return ch.id === selectedChannel; });
  var channelModels = [];
  if (selectedChannelObj && selectedChannelObj.models) {
    channelModels = selectedChannelObj.models.split(',').map(function(m) { return m.trim(); }).filter(function(m) { return m.length > 0; });
  }
  var pricedModelNames = pricingData.map(function(p) { return p.model_name; });
  var availableModels = channelModels.filter(function(m) { return pricedModelNames.indexOf(m) === -1; });

  useEffect(function() {
    if (adminMode && !fetchedRef.current) {
      fetchedRef.current = true;
      API.get('/api/channel/?p=1&page_size=500')
        .then(function(res) {
          if (res.data.success) {
            var chList = Array.isArray(res.data.data) ? res.data.data : (res.data.data && res.data.data.items) || [];
            setChannels(chList);
            if (chList.length > 0 && !selectedChannel) { setSelectedChannel(chList[0].id); }
          }
        }).catch(function() {});
    }
  }, []);

  useEffect(function() {
    if (selectedChannel) {
      setLoading(true);
      API.get('/api/channel/' + selectedChannel + '/pricing')
        .then(function(res) { if (res.data.success) setPricingData(Array.isArray(res.data.data) ? res.data.data : (res.data.data && (res.data.data.items || res.data.data)) || []); else showError(res.data.message || t('获取定价失败')); })
        .catch(function(e) { showError(e.message || t('获取定价失败')); })
        .finally(function() { setLoading(false); });
    }
  }, [selectedChannel]);

  var channelCols = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: t('渠道'), dataIndex: 'name', render: function(v) { return React.createElement(Text, { strong: true }, v || '-'); } },
    { title: t('类型'), dataIndex: 'type', render: function(v) { return React.createElement(Tag, null, v); } },
    { title: t('状态'), dataIndex: 'status', render: function(v) { return React.createElement(Tag, { color: v === 1 ? 'green' : 'red' }, v === 1 ? t('启用') : t('禁用')); } },
    { title: t('操作'), render: function(value, r) { return React.createElement(Button, { type: 'primary', theme: 'borderless', onClick: function() { setSelectedChannel(r.id); } }, t('查看定价')); } },
  ];

  var modelCols = [
    { title: t('模型'), dataIndex: 'model_name', render: function(v) { return React.createElement(Text, { strong: true }, v); } },
    { title: t('类型'), dataIndex: 'pricing_type', render: function(v) { return React.createElement(Tag, { color: 'blue' }, v); } },
    { title: t('输入成本 (/1M)'), dataIndex: 'cost_price_input', render: function(v) { return '$' + (v ? v.toFixed(4) : '0.0000'); } },
    { title: t('不含视频输入'), dataIndex: 'non_video_input_cost', render: function(v) { return '$' + (v ? v.toFixed(4) : '0.0000'); } },
    { title: t('含视频输入'), dataIndex: 'video_input_cost', render: function(v) { return '$' + (v ? v.toFixed(4) : '0.0000'); } },
    { title: t('输出成本 (/1M)'), dataIndex: 'cost_price_output', render: function(v) { return '$' + (v ? v.toFixed(4) : '0.0000'); } },
    { title: t('缓存命中'), dataIndex: 'cache_hit_cost', render: function(v) { return '$' + (v ? v.toFixed(4) : '0.0000'); } },
    { title: t('缓存未命中'), dataIndex: 'cache_miss_cost', render: function(v) { return '$' + (v ? v.toFixed(4) : '0.0000'); } },
    { title: t('显式缓存创建'), dataIndex: 'explicit_cache_create_cost', render: function(v) { return '$' + (v ? v.toFixed(4) : '0.0000'); } },
    { title: t('显式缓存命中'), dataIndex: 'explicit_cache_hit_cost', render: function(v) { return '$' + (v ? v.toFixed(4) : '0.0000'); } },
    { title: t('固定/次'), dataIndex: 'fixed_price_per_call', render: function(v) { return '$' + (v ? v.toFixed(4) : '0.0000'); } },
    { title: t('状态'), dataIndex: 'status', render: function(v) { return React.createElement(Tag, { color: v === 1 ? 'green' : 'red' }, v === 1 ? t('启用') : t('禁用')); } },
    { title: t('操作'), render: function(v, r) {
      return React.createElement(Space, null,
        React.createElement(Button, { type: 'tertiary', theme: 'borderless', icon: React.createElement(Edit, { size: 16 }), onClick: function() { setEditingItem(r); setModelName(r.model_name || ''); setPricingType(r.pricing_type || 'token_based'); setCostPriceInput(r.cost_price_input || 0); setCostPriceOutput(r.cost_price_output || 0); setNonVideoInputCost(r.non_video_input_cost || 0); setVideoInputCost(r.video_input_cost || 0); setCacheHitCost(r.cache_hit_cost || 0); setCacheMissCost(r.cache_miss_cost || 0); setExplicitCacheCreateCost(r.explicit_cache_create_cost || 0); setExplicitCacheHitCost(r.explicit_cache_hit_cost || 0); setFixedPrice(r.fixed_price_per_call || 0); setAddModalVisible(true); } }),
        React.createElement(Button, { type: 'danger', theme: 'borderless', icon: React.createElement(Trash2, { size: 16 }), onClick: function() { handleDelete(r.id); } })
      );
    } },
  ];

  var handleDelete = function(id) {
    Modal.confirm({ title: t('确认删除'), content: t('确定要删除这个模型的定价配置吗？'), onOk: function() {
      API.delete('/api/channel/pricing/' + id)
        .then(function(res) { if (res.data.success && selectedChannel) { API.get('/api/channel/' + selectedChannel + '/pricing').then(function(r) { if (r.data.success) setPricingData(Array.isArray(r.data.data) ? r.data.data : (r.data.data && r.data.data.items) || []); }); } else showError(res.data.message || t('删除失败')); })
        .catch(function(e) { showError(e.message || t('删除失败')); });
    }});
  };

  var handleSave = function() {
    setLoading(true);
    var payload = { pricing_type: pricingType, cost_price_input: costPriceInput, cost_price_output: costPriceOutput, non_video_input_cost: nonVideoInputCost, video_input_cost: videoInputCost, cache_hit_cost: cacheHitCost, cache_miss_cost: cacheMissCost, explicit_cache_create_cost: explicitCacheCreateCost, explicit_cache_hit_cost: explicitCacheHitCost, fixed_price_per_call: fixedPrice };
    var req;
    if (editingItem) req = API.put('/api/channel/pricing/' + editingItem.id, payload);
    else req = API.post('/api/channel/' + selectedChannel + '/pricing', Object.assign({ model_name: modelName }, payload));
    req.then(function(res) {
      if (res.data.success) {
        setAddModalVisible(false);
        if (selectedChannel) API.get('/api/channel/' + selectedChannel + '/pricing').then(function(r) { if (r.data.success) setPricingData(Array.isArray(r.data.data) ? r.data.data : (r.data.data && r.data.data.items) || []); });
      } else showError(res.data.message || t('保存失败'));
    }).catch(function(e) { showError(e.message || t('保存失败')); }).finally(function() { setLoading(false); });
  };

  if (!adminMode) {
    return React.createElement('div', { className: 'mt-[60px] px-2' },
      React.createElement('div', { style: { padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', height: 256 } },
        React.createElement(Text, { type: 'tertiary' }, t('只有管理员可以访问成本定价管理'))
      )
    );
  }

  var channelSelectElement = React.createElement('div', { style: { marginBottom: 16 } },
    React.createElement('label', { style: { display: 'block', marginBottom: 4, fontWeight: 600 } }, t('选择渠道：')),
    React.createElement('select', {
      value: selectedChannel || '',
      onChange: function(e) { setSelectedChannel(parseInt(e.target.value) || null); },
      style: { width: '100%', maxWidth: 400, padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14 }
    },
      React.createElement('option', { value: '' }, t('-- 请选择渠道 --')),
      channels.map(function(ch) { return React.createElement('option', { key: ch.id, value: ch.id }, ch.name + ' (ID: ' + ch.id + ')'); })
    )
  );

  var tabItems = [
    { tab: t('模型定价'), itemKey: 'models' },
    { tab: t('渠道列表'), itemKey: 'channels' },
    { tab: t('定价规则'), itemKey: 'rules' },
  ];

  var tabContent = null;
  if (activeTab === 'models') {
    tabContent = React.createElement(Card, { title: selectedChannel && selectedChannelObj ? selectedChannelObj.name + t(' - 模型定价') : t('模型定价') },
      channelSelectElement,
      selectedChannel ? React.createElement(Button, { type: 'primary', icon: React.createElement(Plus, { size: 16 }), onClick: function() { setEditingItem(null); setModelName(''); setPricingType('token_based'); setCostPriceInput(0); setCostPriceOutput(0); setNonVideoInputCost(0); setVideoInputCost(0); setCacheHitCost(0); setCacheMissCost(0); setExplicitCacheCreateCost(0); setExplicitCacheHitCost(0); setFixedPrice(0); setAddModalVisible(true); }, style: { marginBottom: 16 } }, t('添加模型定价')) : null,
      React.createElement(Table, { columns: modelCols, dataSource: pricingData, pagination: { pageSize: 10 }, scroll: { x: 1400 } })
    );
  } else if (activeTab === 'channels') {
    tabContent = React.createElement(Card, null,
      React.createElement(Table, { columns: channelCols, dataSource: channels, pagination: { pageSize: 10 } })
    );
  } else if (activeTab === 'rules') {
    tabContent = React.createElement(Card, { title: t('定价规则配置') },
      React.createElement(Text, { strong: true }, t('定价说明')),
      React.createElement('br'),
      React.createElement(Text, { type: 'tertiary', style: { display: 'block', marginTop: 8 } },
        React.createElement('span', null, t('• token_based: 按 token 数量计费')),
        React.createElement('br'),
        React.createElement('span', null, t('• fixed: 按次计费')),
        React.createElement('br'),
        React.createElement('span', null, t('• 价格单位：美元 / 1M tokens'))
      )
    );
  }

  var modelNameOptions = [];
  if (channelModels.length > 0) {
    channelModels.forEach(function(m) {
      var isPriced = pricedModelNames.indexOf(m) !== -1;
      modelNameOptions.push(React.createElement('option', { key: m, value: m }, m + (isPriced ? t(' (已定价)') : '')));
    });
  }

  var inputStyle = { width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 8 };

  return React.createElement('div', { className: 'mt-[60px] px-2' },
    React.createElement(Spin, { spinning: loading },
      React.createElement('div', { style: { padding: 24 } },
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 } },
          React.createElement(Title, { heading: 3, style: { margin: 0 } }, t('成本定价管理')),
          React.createElement(Space, null)
        ),
        React.createElement('div', { style: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' } },
          React.createElement(Card, { className: 'stat-card-3d', style: { flex: 1, minWidth: 200 } },
            React.createElement(Space, null,
              React.createElement(DollarSign, { size: 24, color: '#1890ff' }),
              React.createElement('div', null,
                React.createElement(Text, { type: 'tertiary' }, t('已配置模型')),
                React.createElement('br'),
                React.createElement(Text, { strong: true, style: { fontSize: 24, color: '#1890ff' } }, pricingData.length)
              )
            )
          ),
          React.createElement(Card, { className: 'stat-card-3d', style: { flex: 1, minWidth: 200 } },
            React.createElement(Space, null,
              React.createElement(Activity, { size: 24, color: '#52c41a' }),
              React.createElement('div', null,
                React.createElement(Text, { type: 'tertiary' }, t('已启用')),
                React.createElement('br'),
                React.createElement(Text, { strong: true, style: { fontSize: 24, color: '#52c41a' } }, pricingData.filter(function(m) { return m.status === 1; }).length)
              )
            )
          ),
          React.createElement(Card, { className: 'stat-card-3d', style: { flex: 1, minWidth: 200 } },
            React.createElement(Space, null,
              React.createElement(Settings, { size: 24, color: '#722ed1' }),
              React.createElement('div', null,
                React.createElement(Text, { type: 'tertiary' }, t('渠道数')),
                React.createElement('br'),
                React.createElement(Text, { strong: true, style: { fontSize: 24, color: '#722ed1' } }, channels.length)
              )
            )
          )
        ),
        React.createElement(Tabs, { type: 'line', activeKey: activeTab, onChange: setActiveTab, tabList: tabItems },
          tabContent
        ),
        React.createElement(Modal, { title: editingItem ? t('编辑模型定价') : t('添加模型定价'), visible: addModalVisible, onCancel: function() { setAddModalVisible(false); }, footer: null },
          React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 16 } },
            !editingItem ? React.createElement('div', null,
              React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('模型名称')),
              channelModels.length > 0 ?
                React.createElement('select', { value: modelName, onChange: function(e) { setModelName(e.target.value); }, style: inputStyle },
                  React.createElement('option', { value: '' }, t('-- 请选择模型 --')), modelNameOptions
                ) :
                React.createElement('input', { value: modelName, onChange: function(e) { setModelName(e.target.value); }, style: inputStyle, placeholder: t('例如: gpt-4') })
            ) : null,
            React.createElement('div', null,
              React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('定价类型')),
              React.createElement('select', { value: pricingType, onChange: function(e) { setPricingType(e.target.value); }, style: inputStyle },
                React.createElement('option', { value: 'token_based' }, t('按 Token 计费')),
                React.createElement('option', { value: 'fixed' }, t('按次计费'))
              )
            ),
            React.createElement('div', { style: { display: 'flex', gap: 12 } },
              React.createElement('div', { style: { flex: 1 } },
                React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('输入成本 ($/1M tokens)')),
                React.createElement('input', { type: 'number', step: '0.0001', value: costPriceInput, onChange: function(e) { setCostPriceInput(parseFloat(e.target.value) || 0); }, style: inputStyle })
              ),
              React.createElement('div', { style: { flex: 1 } },
                React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('输出成本 ($/1M tokens)')),
                React.createElement('input', { type: 'number', step: '0.0001', value: costPriceOutput, onChange: function(e) { setCostPriceOutput(parseFloat(e.target.value) || 0); }, style: inputStyle })
              )
            ),
            React.createElement('div', { style: { display: 'flex', gap: 12 } },
              React.createElement('div', { style: { flex: 1 } },
                React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('不含视频输入 ($/1M)')),
                React.createElement('input', { type: 'number', step: '0.0001', value: nonVideoInputCost, onChange: function(e) { setNonVideoInputCost(parseFloat(e.target.value) || 0); }, style: inputStyle })
              ),
              React.createElement('div', { style: { flex: 1 } },
                React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('含视频输入 ($/1M)')),
                React.createElement('input', { type: 'number', step: '0.0001', value: videoInputCost, onChange: function(e) { setVideoInputCost(parseFloat(e.target.value) || 0); }, style: inputStyle })
              )
            ),
            React.createElement('div', { style: { display: 'flex', gap: 12 } },
              React.createElement('div', { style: { flex: 1 } },
                React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('缓存命中 ($/1M)')),
                React.createElement('input', { type: 'number', step: '0.0001', value: cacheHitCost, onChange: function(e) { setCacheHitCost(parseFloat(e.target.value) || 0); }, style: inputStyle })
              ),
              React.createElement('div', { style: { flex: 1 } },
                React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('缓存未命中 ($/1M)')),
                React.createElement('input', { type: 'number', step: '0.0001', value: cacheMissCost, onChange: function(e) { setCacheMissCost(parseFloat(e.target.value) || 0); }, style: inputStyle })
              )
            ),
            React.createElement('div', { style: { display: 'flex', gap: 12 } },
              React.createElement('div', { style: { flex: 1 } },
                React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('显式缓存创建 ($/1M)')),
                React.createElement('input', { type: 'number', step: '0.0001', value: explicitCacheCreateCost, onChange: function(e) { setExplicitCacheCreateCost(parseFloat(e.target.value) || 0); }, style: inputStyle })
              ),
              React.createElement('div', { style: { flex: 1 } },
                React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('显式缓存命中 ($/1M)')),
                React.createElement('input', { type: 'number', step: '0.0001', value: explicitCacheHitCost, onChange: function(e) { setExplicitCacheHitCost(parseFloat(e.target.value) || 0); }, style: inputStyle })
              )
            ),
            React.createElement('div', null,
              React.createElement('label', { style: { display: 'block', marginBottom: 4 } }, t('固定价格/次 ($)')),
              React.createElement('input', { type: 'number', step: '0.0001', value: fixedPrice, onChange: function(e) { setFixedPrice(parseFloat(e.target.value) || 0); }, style: inputStyle })
            ),
            React.createElement('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 8 } },
              React.createElement(Button, { type: 'tertiary', onClick: function() { setAddModalVisible(false); } }, t('取消')),
              React.createElement(Button, { type: 'primary', icon: React.createElement(Save, { size: 16 }), loading: loading, onClick: handleSave }, t('保存'))
            )
          )
        )
      )
    )
  );
};

export default CostPricing;
