/*
Copyright (C) 2025 Freetoken
SPDX-License-Identifier: AGPL-3.0-or-later
*/

import React, { useState, useEffect, useContext, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Row, Col, Typography, Space, Tag, Skeleton, Table, Button } from '@douyinfe/semi-ui';
import { API, renderQuota } from '../../helpers';
import { StatusContext } from '../../context/Status';
import { VChart } from '@visactor/react-vchart';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const Billing = () => {
  const { t } = useTranslation();
  const [statusState] = useContext(StatusContext);
  const displayInCurrency = statusState?.status?.display_in_currency;
  const quotaPerUnit = statusState?.status?.quota_per_unit;
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({ month: 0, today: 0, total: 0, recent: [] });
  const [dailyStats, setDailyStats] = useState([]);
  const [modelStats, setModelStats] = useState([]);

  const now = useMemo(() => Date.now(), []);
  const todayStart = useMemo(() => dayjs().startOf('day').unix(), []);
  const monthStart = useMemo(() => dayjs().startOf('month').unix(), []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        // 1. 本月统计
        const [monthRes, todayRes, dailyRes, modelRes, logRes] = await Promise.all([
          API.get(`/api/log/self/stat?start_timestamp=${monthStart}&end_timestamp=${Math.floor(now / 1000)}`),
          API.get(`/api/log/self/stat?start_timestamp=${todayStart}&end_timestamp=${Math.floor(now / 1000)}`),
          API.get(`/api/costpricing/daily-cost/self?start_timestamp=${monthStart}&end_timestamp=${Math.floor(now / 1000)}`),
          API.get(`/api/costpricing/model-stats/self?start_timestamp=${monthStart}&end_timestamp=${Math.floor(now / 1000)}`),
          API.get('/api/log/self/?p=0&page_size=10'),
        ]);

        setSummary({
          month: monthRes.data.data?.quota || 0,
          today: todayRes.data.data?.quota || 0,
          total: 0, // no total stat endpoint, could get from user
          recent: logRes.data?.data?.items || [],
        });
        setDailyStats(dailyRes.data.data || []);
        setModelStats(modelRes.data.data || []);
      } catch (e) {
        console.error('Billing data loading failed:', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // VChart spec for daily cost bar chart
  const dailyChartData = useMemo(() => {
    const vals = dailyStats.map(d => ({
      date: d.date,
      quota: d.total_quota,
      label: renderQuota(d.total_quota),
    }));
    return vals;
  }, [dailyStats, displayInCurrency, quotaPerUnit]);

  const barSpec = {
    type: 'bar',
    data: [{ values: dailyChartData }],
    xField: 'date',
    yField: 'quota',
    seriesField: 'date',
    tooltip: {
      mark: { title: 'date', content: [{ key: 'date', field: 'date' }, { key: 'quota', field: 'quota', value: (d) => d.label }] },
    },
    barWidth: '60%',
    label: { visible: false },
    axes: [
      { orient: 'bottom', type: 'band', label: { style: { fontSize: 10 } } },
      { orient: 'left', type: 'linear', title: { visible: true, text: t('消耗额度') } },
    ],
  };

  // Model usage pie chart
  const pieSpec = {
    type: 'pie',
    data: [{ values: modelStats.map(m => ({ type: m.model_name, value: m.total_quota })) }],
    categoryField: 'type',
    valueField: 'value',
    outerRadius: 0.7,
    label: { visible: true, style: { fontSize: 10 } },
    tooltip: { mark: { content: [{ key: 'type', field: 'type' }, { key: 'value', field: 'value' }] } },
    legends: { visible: true, orient: 'bottom' },
  };

  // Recent transactions columns
  const columns = [
    { title: t('模型'), dataIndex: 'model_name', width: 120 },
    { title: t('令牌'), dataIndex: 'token_name', width: 100 },
    { title: t('金额'), dataIndex: 'quota', width: 90, render: (v) => renderQuota(v) },
    { title: t('时间'), dataIndex: 'created_at', width: 150, render: (v) => v ? dayjs(v * 1000).format('YYYY-MM-DD HH:mm') : '-' },
  ];

  const skeleton = (
    <div style={{ padding: 24 }}>
      {[1,2,3].map(i => <Skeleton.Title key={i} style={{ width: '30%', height: 32, marginBottom: 16, borderRadius: 8 }} />)}
      <Skeleton.Paragraph rows={4} />
    </div>
  );

  if (loading) return skeleton;

  return (
    <div className='mt-[60px] px-2'>
      <div style={{ marginBottom: 24 }}>
        <Title heading={4}>{t('资金管理')}</Title>
        <Text type='secondary'>{t('查看 API 使用产生的费用明细与统计')}</Text>
      </div>

      {/* Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={8}>
          <Card bodyStyle={{ padding: '20px 24px' }} className='!rounded-2xl shadow-sm'>
            <Text type='secondary'>{t('本月消耗')}</Text>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>
              {renderQuota(summary.month)}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card bodyStyle={{ padding: '20px 24px' }} className='!rounded-2xl shadow-sm'>
            <Text type='secondary'>{t('今日消耗')}</Text>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>
              {renderQuota(summary.today)}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card bodyStyle={{ padding: '20px 24px' }} className='!rounded-2xl shadow-sm'>
            <Text type='secondary'>{t('本月调用次数')}</Text>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>
              {dailyStats.reduce((a, d) => a + (d.total_calls || 0), 0).toLocaleString()}
            </div>
          </Card>
        </Col>
      </Row>

      {/* Charts */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} md={16}>
          <Card title={t('每日消耗')} className='!rounded-2xl shadow-sm'>
            <div style={{ height: 260 }}>
              {dailyChartData.length > 0 ? (
                <VChart spec={barSpec} />
              ) : (
                <div style={{ padding: 60, textAlign: 'center', color: '#999' }}>{t('暂无数据')}</div>
              )}
            </div>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card title={t('模型分布')} className='!rounded-2xl shadow-sm'>
            <div style={{ height: 260 }}>
              {modelStats.length > 0 ? (
                <VChart spec={pieSpec} />
              ) : (
                <div style={{ padding: 60, textAlign: 'center', color: '#999' }}>{t('暂无数据')}</div>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {/* Recent Transactions */}
      <Card title={t('最近调用')} className='!rounded-2xl shadow-sm'>
        <Table
          columns={columns}
          dataSource={summary.recent.slice(0, 10)}
          pagination={false}
          size='small'
          empty={<Text type='secondary'>{t('尚无调用记录')}</Text>}
        />
      </Card>
    </div>
  );
};

export default Billing;
