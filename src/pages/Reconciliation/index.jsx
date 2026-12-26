import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  DatePicker,
  Input,
  Modal,
  Select,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from '@douyinfe/semi-ui';
import { Download, RefreshCw, Search, Key, Users, Eye } from 'lucide-react';
import { API, renderNumber, renderQuota, showError, showSuccess } from '../../helpers';

const { Title, Text } = Typography;

const toYMD = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getQuickRange = (preset) => {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let start = new Date(end);
  if (preset === 'today') {
    start = new Date(end);
  } else if (preset === '7d') {
    start.setDate(end.getDate() - 6);
  } else if (preset === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (preset === 'lastmonth') {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    return [start, lastEnd];
  } else if (preset === '30d') {
    start.setDate(end.getDate() - 29);
  } else if (preset === 'all') {
    start = new Date(2020, 0, 1);
  }
  return [start, end];
};

const downloadCSV = (filename, headers, rows) => {
  const escapeCell = (val) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const renderTokenStatus = (status, t) => {
  switch (status) {
    case 1:
      return <Tag color="green" size="small">{t("已启用")}</Tag>;
    case 2:
      return <Tag color="red" size="small">{t("已禁用")}</Tag>;
    case 3:
      return <Tag color="orange" size="small">{t("已过期")}</Tag>;
    case 4:
      return <Tag color="grey" size="small">{t("已耗尽")}</Tag>;
    default:
      return <Tag color="grey" size="small">{t("未知")}</Tag>;
  }
};

const Reconciliation = () => {
  const { t } = useTranslation();
  const [dimension, setDimension] = useState('user');
  const [preset, setPreset] = useState('month');
  const [dateRange, setDateRange] = useState(() => getQuickRange('month'));
  const [keyword, setKeyword] = useState('');
  const [onlyActive, setOnlyActive] = useState(false);

  const [loading, setLoading] = useState(false);
  const [userRows, setUserRows] = useState([]);
  const [tokenRows, setTokenRows] = useState([]);

  const [detailVisible, setDetailVisible] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTitle, setDetailTitle] = useState('');
  const [detailRows, setDetailRows] = useState([]);

  const getTimestamps = useCallback(() => {
    const [sDate, eDate] = dateRange || getQuickRange('month');
    const startTs = Math.floor(
      new Date(sDate.getFullYear(), sDate.getMonth(), sDate.getDate(), 0, 0, 0).getTime() / 1000,
    );
    const endTs =
      Math.floor(
        new Date(eDate.getFullYear(), eDate.getMonth(), eDate.getDate(), 0, 0, 0).getTime() / 1000,
      ) + 86400;
    return { startTs, endTs, label: `${toYMD(sDate)} ~ ${toYMD(eDate)}` };
  }, [dateRange]);

  const fetchData = useCallback(async () => {
    const { startTs, endTs } = getTimestamps();
    setLoading(true);
    try {
      const endpoint =
        dimension === 'user'
          ? '/api/reconciliation/summary'
          : '/api/reconciliation/token-summary';
      const res = await API.get(endpoint, {
        params: {
          start_timestamp: startTs,
          end_timestamp: endTs,
          keyword: keyword.trim(),
        },
      });
      if (res.data?.success) {
        const list = Array.isArray(res.data.data) ? res.data.data : [];
        if (dimension === 'user') {
          setUserRows(list);
        } else {
          setTokenRows(list);
        }
      } else {
        showError(res.data?.message || t('获取对账数据失败'));
      }
    } catch {
      showError(t('获取对账数据失败'));
    } finally {
      setLoading(false);
    }
  }, [dimension, getTimestamps, keyword]);

  useEffect(() => {
    fetchData();
  }, [dimension, dateRange]);

  const handlePresetChange = (val) => {
    setPreset(val);
    setDateRange(getQuickRange(val));
  };

  const activeRows = useMemo(() => {
    const raw = dimension === 'user' ? userRows : tokenRows;
    if (!onlyActive) return raw;
    return raw.filter((r) => (r.period_used_quota || 0) !== 0 || (r.calls || 0) > 0);
  }, [dimension, userRows, tokenRows, onlyActive]);

  const totals = useMemo(() => {
    return activeRows.reduce(
      (acc, r) => {
        acc.count += 1;
        acc.calls += r.calls || 0;
        acc.quota += r.period_used_quota || 0;
        acc.prompt += r.prompt_tokens || 0;
        acc.completion += r.completion_tokens || 0;
        return acc;
      },
      { count: 0, calls: 0, quota: 0, prompt: 0, completion: 0 },
    );
  }, [activeRows]);

  const openDetail = async (record) => {
    const { startTs, endTs, label } = getTimestamps();
    setDetailVisible(true);
    setDetailLoading(true);
    setDetailRows([]);
    if (dimension === 'user') {
      setDetailTitle(`用户对账明细：${record.username} (ID: ${record.user_id}) · ${label}`);
    } else {
      setDetailTitle(
        `密钥对账明细：${record.token_name || t('未命名密钥')} (${record.key_masked || 'ID:' + record.token_id}) · ${label}`,
      );
    }
    try {
      const endpoint =
        dimension === 'user'
          ? '/api/reconciliation/detail'
          : '/api/reconciliation/token-detail';
      const params =
        dimension === 'user'
          ? { user_id: record.user_id, start_timestamp: startTs, end_timestamp: endTs }
          : { token_id: record.token_id, start_timestamp: startTs, end_timestamp: endTs };
      const res = await API.get(endpoint, { params });
      if (res.data?.success) {
        setDetailRows(Array.isArray(res.data.data) ? res.data.data : []);
      } else {
        showError(res.data?.message || t('获取消费明细失败'));
      }
    } catch {
      showError(t('获取消费明细失败'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleExportMain = () => {
    const { label } = getTimestamps();
    if (!activeRows.length) {
      showError(t('当前无数据可导出'));
      return;
    }
    if (dimension === 'user') {
      const headers = [
        t('时间范围'),
        t('用户ID'),
        t('用户名'),
        t('显示名'),
        t('分组'),
        t('调用次数'),
        t('输入Tokens'),
        t('输出Tokens'),
        t('时段净消费'),
        t('剩余额度'),
        t('账户总额度'),
        t('使用模型'),
      ];
      const rows = activeRows.map((r) => [
        label,
        r.user_id,
        r.username,
        r.display_name || '',
        r.group || '',
        r.calls || 0,
        r.prompt_tokens || 0,
        r.completion_tokens || 0,
        renderQuota(r.period_used_quota || 0, 4),
        renderQuota(r.remaining_quota || 0, 4),
        renderQuota(r.total_quota || 0, 4),
        r.models || '',
      ]);
      downloadCSV(`reconciliation_users_${label.replace(/\s+/g, '')}.csv`, headers, rows);
    } else {
      const headers = [
        t('时间范围'),
        t('密钥ID'),
        t('密钥名称'),
        t('密钥掩码'),
        t('所属用户'),
        t('状态'),
        t('调用次数'),
        t('输入Tokens'),
        t('输出Tokens'),
        t('时段净消费'),
        t('密钥剩余额度'),
        t('密钥累计已用'),
        t('使用模型'),
      ];
      const rows = activeRows.map((r) => [
        label,
        r.token_id,
        r.token_name || '',
        r.key_masked || '',
        `${r.username || ''} (#${r.user_id})`,
        r.status === 1 ? t('已启用') : r.status === 2 ? t('已禁用') : r.status === 3 ? t('已过期') : t('已耗尽'),
        r.calls || 0,
        r.prompt_tokens || 0,
        r.completion_tokens || 0,
        renderQuota(r.period_used_quota || 0, 4),
        r.unlimited_quota ? t('无限额度') : renderQuota(r.remain_quota || 0, 4),
        renderQuota(r.used_quota || 0, 4),
        r.models || '',
      ]);
      downloadCSV(`reconciliation_tokens_${label.replace(/\s+/g, '')}.csv`, headers, rows);
    }
    showSuccess(t('对账报表已导出'));
  };

  const handleExportDetail = () => {
    if (!detailRows.length) {
      showError(t('当前明细为空'));
      return;
    }
    const headers = [t('渠道ID'), t('渠道名称'), t('模型'), t('调用次数'), t('输入Tokens'), t('输出Tokens'), t('净消费')];
    const rows = detailRows.map((r) => [
      r.channel_id,
      r.channel_name || '',
      r.model_name || '',
      r.calls || 0,
      r.prompt_tokens || 0,
      r.completion_tokens || 0,
      renderQuota(r.net_quota || 0, 4),
    ]);
    downloadCSV(`reconciliation_detail_${Date.now()}.csv`, headers, rows);
    showSuccess(t('消费明细已导出'));
  };

  const renderModelsCell = (models) => {
    if (!models) return <Text type="tertiary">-</Text>;
    const list = models.split(',').filter(Boolean);
    if (!list.length) return <Text type="tertiary">-</Text>;
    return (
      <div className="flex flex-wrap gap-1 max-w-[260px]">
        {list.slice(0, 4).map((m) => (
          <Tag key={m} size="small" color="blue">
            {m}
          </Tag>
        ))}
        {list.length > 4 && (
          <Tag size="small" color="grey">
            +{list.length - 4}
          </Tag>
        )}
      </div>
    );
  };

  const userColumns = [
    { title: t('用户ID'), dataIndex: 'user_id', width: 80 },
    {
      title: t('用户账户'),
      dataIndex: 'username',
      width: 170,
      render: (text, record) => (
        <div>
          <div className="font-medium text-slate-900">{text}</div>
          {record.display_name && record.display_name !== text && (
            <div className="text-xs text-slate-500">{record.display_name}</div>
          )}
        </div>
      ),
    },
    {
      title: t('分组'),
      dataIndex: 'group',
      width: 100,
      render: (v) => <Tag size="small">{v || 'default'}</Tag>,
    },
    {
      title: t('调用次数'),
      dataIndex: 'calls',
      align: 'right',
      width: 100,
      sorter: (a, b) => (a.calls || 0) - (b.calls || 0),
      render: (v) => renderNumber(v || 0),
    },
    {
      title: t('Token 消耗 (入/出)'),
      dataIndex: 'prompt_tokens',
      align: 'right',
      width: 160,
      render: (_, r) => (
        <span className="font-mono text-xs">
          {renderNumber(r.prompt_tokens || 0)} / {renderNumber(r.completion_tokens || 0)}
        </span>
      ),
    },
    {
      title: t('时段净消费'),
      dataIndex: 'period_used_quota',
      align: 'right',
      width: 130,
      sorter: (a, b) => (a.period_used_quota || 0) - (b.period_used_quota || 0),
      render: (v) => (
        <span className="font-semibold text-sky-700">{renderQuota(v || 0, 4)}</span>
      ),
    },
    {
      title: t('当前剩余额度'),
      dataIndex: 'remaining_quota',
      align: 'right',
      width: 130,
      render: (v) => renderQuota(v || 0, 2),
    },
    {
      title: t('账户总额度'),
      dataIndex: 'total_quota',
      align: 'right',
      width: 130,
      render: (v) => renderQuota(v || 0, 2),
    },
    { title: t('使用模型'), dataIndex: 'models', render: renderModelsCell },
    {
      title: t('操作'),
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button size="small" theme="light" icon={<Eye size={14} />} onClick={() => openDetail(record)}>
          {t("明细")}
        </Button>
      ),
    },
  ];

  const tokenColumns = [
    { title: t('密钥ID'), dataIndex: 'token_id', width: 80 },
    {
      title: t('密钥名称 / Key'),
      dataIndex: 'token_name',
      width: 210,
      render: (text, record) => (
        <div>
          <div className="font-medium text-slate-900">{text || t('未命名密钥')}</div>
          <div className="font-mono text-xs text-slate-500">{record.key_masked || '-'}</div>
        </div>
      ),
    },
    {
      title: t('所属用户'),
      dataIndex: 'username',
      width: 140,
      render: (text, record) => (
        <span>
          {text || '-'} <Text type="tertiary" size="small">(#{record.user_id})</Text>
        </span>
      ),
    },
    { title: t('状态'), dataIndex: 'status', width: 85, render: (v) => renderTokenStatus(v, t) },
    {
      title: t('调用次数'),
      dataIndex: 'calls',
      align: 'right',
      width: 100,
      sorter: (a, b) => (a.calls || 0) - (b.calls || 0),
      render: (v) => renderNumber(v || 0),
    },
    {
      title: t('Token 消耗 (入/出)'),
      dataIndex: 'prompt_tokens',
      align: 'right',
      width: 160,
      render: (_, r) => (
        <span className="font-mono text-xs">
          {renderNumber(r.prompt_tokens || 0)} / {renderNumber(r.completion_tokens || 0)}
        </span>
      ),
    },
    {
      title: t('时段净消费'),
      dataIndex: 'period_used_quota',
      align: 'right',
      width: 130,
      sorter: (a, b) => (a.period_used_quota || 0) - (b.period_used_quota || 0),
      render: (v) => (
        <span className="font-semibold text-sky-700">{renderQuota(v || 0, 4)}</span>
      ),
    },
    {
      title: t('密钥剩余额度'),
      dataIndex: 'remain_quota',
      align: 'right',
      width: 130,
      render: (v, r) =>
        r.unlimited_quota ? <Tag color="teal" size="small">{t("无限额度")}</Tag> : renderQuota(v || 0, 2),
    },
    {
      title: t('累计已用'),
      dataIndex: 'used_quota',
      align: 'right',
      width: 120,
      render: (v) => renderQuota(v || 0, 2),
    },
    { title: t('使用模型'), dataIndex: 'models', render: renderModelsCell },
    {
      title: t('操作'),
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button size="small" theme="light" icon={<Eye size={14} />} onClick={() => openDetail(record)}>
          {t("明细")}
        </Button>
      ),
    },
  ];

  const detailColumns = [
    { title: t('渠道ID'), dataIndex: 'channel_id', width: 90 },
    { title: t('渠道名称'), dataIndex: 'channel_name', width: 160, render: (v) => v || '-' },
    { title: t('模型'), dataIndex: 'model_name', render: (v) => <Tag color="blue">{v || '-'}</Tag> },
    { title: t('调用次数'), dataIndex: 'calls', align: 'right', width: 100, render: (v) => renderNumber(v || 0) },
    { title: t('输入 Tokens'), dataIndex: 'prompt_tokens', align: 'right', width: 120, render: (v) => renderNumber(v || 0) },
    { title: t('输出 Tokens'), dataIndex: 'completion_tokens', align: 'right', width: 120, render: (v) => renderNumber(v || 0) },
    {
      title: t('净消费'),
      dataIndex: 'net_quota',
      align: 'right',
      width: 130,
      render: (v) => <span className="font-semibold text-sky-700">{renderQuota(v || 0, 4)}</span>,
    },
  ];

  return (
    <div className="mt-[60px] px-1 pb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Title heading={4} className="!mb-0.5">
            {t("对账管理")}
          </Title>
          <Text type="tertiary" size="small">
            {t("按用户账户或 API 密钥维度统计指定时段的净消费、调用量与 Token 明细")}
          </Text>
        </div>
        <div className="flex items-center gap-2">
          <Button icon={<RefreshCw size={15} />} loading={loading} onClick={fetchData}>
            {t("刷新")}
          </Button>
          <Button type="primary" theme="solid" icon={<Download size={15} />} onClick={handleExportMain}>
            {t("导出 CSV")}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg bg-white shadow-sm px-4 py-3.5" style={{ border: "1px solid #e5e9f0" }}>
          <div className="text-xs text-slate-500">
            {dimension === 'user' ? t('统计用户数') : t('统计密钥数')}
          </div>
          <div className="mt-1 text-xl font-bold text-slate-900">
            {renderNumber(totals.count)}
          </div>
        </div>
        <div className="rounded-lg bg-white shadow-sm px-4 py-3.5" style={{ border: "1px solid #e5e9f0" }}>
          <div className="text-xs text-slate-500">{t("时段总调用次数")}</div>
          <div className="mt-1 text-xl font-bold text-slate-900">
            {renderNumber(totals.calls)}
          </div>
        </div>
        <div className="rounded-lg bg-white shadow-sm px-4 py-3.5" style={{ border: "1px solid #e5e9f0" }}>
          <div className="text-xs text-slate-500">{t("时段净消费总额")}</div>
          <div className="mt-1 text-xl font-bold text-sky-700">
            {renderQuota(totals.quota, 4)}
          </div>
        </div>
        <div className="rounded-lg bg-white shadow-sm px-4 py-3.5" style={{ border: "1px solid #e5e9f0" }}>
          <div className="text-xs text-slate-500">{t("总 Token 消耗 (入 / 出)")}</div>
          <div className="mt-1 font-mono text-base font-bold text-slate-900">
            {renderNumber(totals.prompt)} / {renderNumber(totals.completion)}
          </div>
        </div>
      </div>

      <div className="rounded-lg bg-white shadow-sm p-4" style={{ border: "1px solid #e5e9f0" }}>
        <Tabs type="line" activeKey={dimension} onChange={(k) => setDimension(k)} className="mb-3">
          <Tabs.TabPane
            itemKey="user"
            tab={
              <span className="inline-flex items-center gap-1.5">
                <Users size={15} />
                {t("按用户账户统计")}
              </span>
            }
          />
          <Tabs.TabPane
            itemKey="token"
            tab={
              <span className="inline-flex items-center gap-1.5">
                <Key size={15} />
                {t("按密钥统计")}
              </span>
            }
          />
        </Tabs>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Select
            value={preset}
            onChange={handlePresetChange}
            style={{ width: 120 }}
            optionList={[
              { value: 'today', label: t('今日') },
              { value: '7d', label: t('近 7 天') },
              { value: 'month', label: t('本月') },
              { value: 'lastmonth', label: t('上月') },
              { value: '30d', label: t('近 30 天') },
              { value: 'all', label: t('全部时间') },
            ]}
          />
          <DatePicker
            type="dateRange"
            value={dateRange}
            onChange={(val) => {
              if (Array.isArray(val) && val.length === 2 && val[0] && val[1]) {
                setPreset('custom');
                setDateRange(val);
              }
            }}
            style={{ width: 250 }}
          />
          <Input
            prefix={<Search size={14} />}
            value={keyword}
            onChange={setKeyword}
            onEnterPress={fetchData}
            showClear
            placeholder={
              dimension === 'user' ? t('搜索用户名 / 显示名') : t('搜索密钥名称 / 所属用户 / Key')
            }
            style={{ width: 240 }}
          />
          <Button type="primary" onClick={fetchData} loading={loading}>
            {t("查询")}
          </Button>
          <div className="ml-auto flex items-center gap-2 text-sm text-slate-600">
            <Switch size="small" checked={onlyActive} onChange={setOnlyActive} />
            <span>{t("仅看有消费")}</span>
          </div>
        </div>

        <Table
          columns={dimension === 'user' ? userColumns : tokenColumns}
          dataSource={activeRows}
          rowKey={dimension === 'user' ? 'user_id' : 'token_id'}
          loading={loading}
          size="small"
          scroll={{ x: 1180 }}
          pagination={{ pageSize: 20, showSizeChanger: true }}
          empty={t("所选条件下暂无对账记录")}
        />
      </div>

      <Modal
        title={detailTitle}
        visible={detailVisible}
        onCancel={() => setDetailVisible(false)}
        width={880}
        style={{ maxWidth: '95vw' }}
        footer={
          <div className="flex justify-end gap-2">
            <Button icon={<Download size={14} />} onClick={handleExportDetail}>
              {t("导出明细 CSV")}
            </Button>
            <Button type="primary" onClick={() => setDetailVisible(false)}>
              {t("关闭")}
            </Button>
          </div>
        }
      >
        <Table
          columns={detailColumns}
          dataSource={detailRows}
          rowKey={(r) => `${r.channel_id}-${r.model_name}`}
          loading={detailLoading}
          size="small"
          pagination={false}
          scroll={{ y: 420 }}
          empty={t("该时段无渠道消费明细")}
        />
      </Modal>
    </div>
  );
};

export default Reconciliation;
