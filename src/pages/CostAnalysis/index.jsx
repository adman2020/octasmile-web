/*
Copyright (C) 2025 Freetoken
*/

import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Card, Table, DatePicker, Button, Typography, Space, Tabs, Tag, Spin, Banner } from '@douyinfe/semi-ui';
import { Activity } from 'lucide-react';
import { API, isAdmin, showError } from '../../helpers';

const { Title, Text } = Typography;

const CostAnalysis = () => {

  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [viewType, setViewType] = useState('overview');
  const [dateValues, setDateValues] = useState(null);
  const [modelStats, setModelStats] = useState([]);
  const [channelStats, setChannelStats] = useState([]);
  const [dailyStats, setDailyStats] = useState([]);
  const [totalCost, setTotalCost] = useState(0);
  const [totalCalls, setTotalCalls] = useState(0);
  const [totalTokens, setTotalTokens] = useState(0);
  const fetchedRef = useRef(false);
  const adminMode = isAdmin();

  const fmt = (q) => '$' + ((q || 0) / 500000).toFixed(4);

  const doFetch = (s, e) => {
    if (!s || !e || fetchedRef.current) return;
    fetchedRef.current = true;
    setLoading(true);
    var p = 'start_timestamp=' + s + '&end_timestamp=' + e;
    var urls = adminMode
      ? ['/api/costpricing/model-stats?' + p, '/api/costpricing/channel-cost?' + p, '/api/costpricing/daily-cost?' + p]
      : ['/api/costpricing/model-stats/self?' + p, null, '/api/costpricing/daily-cost/self?' + p];

    Promise.all(urls.map(function(u) { return u ? API.get(u) : Promise.resolve({ data: { success: true, data: [] } }); }))
      .then(function(res) {
        var m = res[0], c = res[1], d = res[2];
        if (m.data.success) {
          var ms = m.data.data || [];
          setModelStats(ms);
          var tc = 0, tk = 0, tl = 0;
          for (var i = 0; i < ms.length; i++) { tc += (ms[i].total_quota || 0); tk += (ms[i].total_calls || 0); tl += (ms[i].total_tokens || 0); }
          setTotalCost(tc);
          setTotalCalls(tk);
          setTotalTokens(tl);
        }
        if (c.data.success) setChannelStats(c.data.data || []);
        if (d.data.success) setDailyStats(d.data.data || []);
      })
      .catch(function(err) { showError(err.message || t('获取数据失败')); })
      .finally(function() { setLoading(false); });
  };

  useEffect(function() {
    var now = Math.floor(Date.now() / 1000);
    var start = now - 7 * 86400;
    setDateValues([new Date(start * 1000), new Date(now * 1000)]);
    doFetch(start, now);
  }, []);

  var modelCols = [
    { title: t('模型'), dataIndex: 'model_name', render: function(v) { return React.createElement(Text, { strong: true }, v); } },
    { title: t('调用'), dataIndex: 'total_calls', render: function(v) { return (v || 0).toLocaleString(); } },
    { title: 'Prompt', dataIndex: 'prompt_tokens', render: function(v) { return (v || 0).toLocaleString(); } },
    { title: 'Completion', dataIndex: 'completion_tokens', render: function(v) { return (v || 0).toLocaleString(); } },
    { title: t('总 Tokens'), dataIndex: 'total_tokens', render: function(v) { return (v || 0).toLocaleString(); } },
    { title: t('成本'), dataIndex: 'total_quota', render: function(v) { return React.createElement(Tag, { color: 'blue' }, fmt(v)); } },
  ];

  var channelCols = [
    { title: t('渠道'), dataIndex: 'channel_name', render: function(v, r) { return React.createElement(Text, { strong: true }, v || '#' + r.channel_id); } },
    { title: t('调用'), dataIndex: 'total_calls', render: function(v) { return (v || 0).toLocaleString(); } },
    { title: 'Tokens', dataIndex: 'total_tokens', render: function(v) { return (v || 0).toLocaleString(); } },
    { title: t('成本'), dataIndex: 'total_quota', render: function(v) { return React.createElement(Tag, { color: 'green' }, fmt(v)); } },
  ];

  var StatCard = function(props) {
    return React.createElement(Card, { className: 'stat-card-3d', style: { flex: 1, minWidth: 200 } },
      React.createElement(Text, { type: 'tertiary' }, props.label),
      React.createElement('br'),
      React.createElement(Text, { strong: true, style: { fontSize: '1.5rem', color: props.color } }, props.value)
    );
  };

  var TrendChart = function() {
    if (!dailyStats || dailyStats.length === 0) {
      return React.createElement('div', { style: { height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' } }, t('暂无数据'));
    }
    var mx = 1;
    for (var i = 0; i < dailyStats.length; i++) { if (dailyStats[i].total_quota > mx) mx = dailyStats[i].total_quota; }
    var bars = dailyStats.map(function(it, idx) {
      var h = Math.max(((it.total_quota || 0) / mx) * 100, 5);
      return React.createElement('div', { key: idx, style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' } },
        React.createElement('div', { style: { width: '100%', background: '#3b82f6', borderRadius: '4px 4px 0 0', height: h + '%' } }),
        React.createElement('div', { style: { fontSize: 12, color: '#6b7280', marginTop: 4 } }, (it.date || '').substring(5))
      );
    });
    return React.createElement('div', { style: { display: 'flex', alignItems: 'flex-end', gap: 8, height: 200, padding: '0 16px' } }, bars);
  };

  var onDateChange = function(dates) {
    if (dates && dates.length === 2) {
      fetchedRef.current = false;
      setDateValues(dates);
      var s = Math.floor(dates[0].getTime() / 1000);
      var e = Math.floor(dates[1].getTime() / 1000);
      doFetch(s, e);
    }
  };

  var onRefresh = function() {
    if (dateValues && dateValues.length === 2) {
      fetchedRef.current = false;
      var s = Math.floor(dateValues[0].getTime() / 1000);
      var e = Math.floor(dateValues[1].getTime() / 1000);
      doFetch(s, e);
    }
  };

  var tabContent = null;
  if (viewType === 'overview') {
    tabContent = React.createElement('div', { style: { display: 'flex', gap: 16, flexWrap: 'wrap' } },
      React.createElement(Card, { title: t('成本趋势'), style: { flex: 2, minWidth: 400 } },
        React.createElement(TrendChart)
      ),
      React.createElement(Card, { title: t('模型分布'), style: { flex: 1, minWidth: 200 } },
        React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
          modelStats.map(function(it, i) {
            var pct = totalCost > 0 ? ((it.total_quota / totalCost) * 100).toFixed(1) : '0';
            return React.createElement('div', { key: i, style: { display: 'flex', justifyContent: 'space-between' } },
              React.createElement(Text, { size: 'small' }, it.model_name),
              React.createElement(Text, { type: 'tertiary', size: 'small' }, pct + '%')
            );
          })
        )
      )
    );
  } else if (viewType === 'models') {
    tabContent = React.createElement(Card, { title: t('按模型统计') },
      React.createElement(Table, { columns: modelCols, dataSource: modelStats, pagination: { pageSize: 10 } })
    );
  } else if (viewType === 'channels' && adminMode) {
    tabContent = React.createElement(Card, { title: t('按渠道统计') },
      React.createElement(Table, { columns: channelCols, dataSource: channelStats, pagination: { pageSize: 10 } })
    );
  }

  var tabItems = [];
  tabItems.push({ tab: t('概览'), itemKey: 'overview' });
  tabItems.push({ tab: t('模型'), itemKey: 'models' });
  if (adminMode) tabItems.push({ tab: t('渠道'), itemKey: 'channels' });

  return React.createElement('div', { className: 'mt-[60px] px-2' },
    React.createElement(Spin, { spinning: loading },
      React.createElement('div', { style: { padding: 24 } },
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 } },
          React.createElement(Title, { heading: 3, style: { margin: 0 } }, t('成本分析')),
          React.createElement(Space, null,
            React.createElement(DatePicker, { type: 'dateRange', value: dateValues, onChange: onDateChange, style: { width: 260 } }),
            React.createElement(Button, { type: 'primary', icon: React.createElement(Activity, { size: 16 }), onClick: onRefresh }, t('刷新'))
          )
        ),
        React.createElement('div', { style: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' } },
          React.createElement(StatCard, { label: t('总成本'), value: fmt(totalCost), color: '#1890ff' }),
          React.createElement(StatCard, { label: t('总调用'), value: totalCalls.toLocaleString(), color: '#52c41a' }),
          React.createElement(StatCard, { label: t('总 Tokens'), value: totalTokens.toLocaleString(), color: '#722ed1' }),
          React.createElement(StatCard, { label: t('模型数'), value: modelStats.length, color: '#fa541c' })
        ),
        React.createElement(Tabs, { type: 'line', activeKey: viewType, onChange: setViewType, tabList: tabItems },
          tabContent
        )
      )
    )
  );
};

export default CostAnalysis;
