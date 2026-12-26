import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  DatePicker,
  Input,
  Select,
  Table,
  Tag,
  Typography,
} from '@douyinfe/semi-ui';
import { Download, RefreshCw, RotateCcw, Search } from 'lucide-react';
import dayjs from 'dayjs';
import { API, renderNumber, renderQuota, showError, showSuccess } from '../../helpers';

const { Title, Text } = Typography;

const getQuickTimeRange = (preset) => {
  const now = new Date();
  if (preset === 'today') {
    return [dayjs().startOf('day').toDate(), dayjs().endOf('day').toDate()];
  }
  if (preset === 'yesterday') {
    const y = dayjs().subtract(1, 'day');
    return [y.startOf('day').toDate(), y.endOf('day').toDate()];
  }
  if (preset === '7d') {
    return [dayjs().subtract(6, 'day').startOf('day').toDate(), dayjs().endOf('day').toDate()];
  }
  if (preset === 'month') {
    return [dayjs().startOf('month').toDate(), dayjs().endOf('day').toDate()];
  }
  if (preset === 'lastmonth') {
    const lm = dayjs().subtract(1, 'month');
    return [lm.startOf('month').toDate(), lm.endOf('month').toDate()];
  }
  if (preset === '30d') {
    return [dayjs().subtract(29, 'day').startOf('day').toDate(), dayjs().endOf('day').toDate()];
  }
  if (preset === 'all') {
    return null;
  }
  return [dayjs().startOf('month').toDate(), now];
};

const formatDiscount = (ratio, t) => {
  const n = Number(ratio);
  if (!Number.isFinite(n) || n <= 0) return '-';
  if (Math.abs(n - 1) < 1e-6) return t('1.0 (原价)');
  if (n < 1) return t('{{fold}}折 ({{n}})', { fold: Number((n * 10).toFixed(2)), n });
  return `${n}x`;
};

const BillingDetail = () => {
  const { t } = useTranslation();
  const [preset, setPreset] = useState('month');
  const [dateRange, setDateRange] = useState(() => getQuickTimeRange('month'));
  const [tokenId, setTokenId] = useState(undefined);
  const [tokenName, setTokenName] = useState('');
  const [username, setUsername] = useState('');
  const [modelName, setModelName] = useState('');
  const [logType, setLogType] = useState(0);

  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [tokenOptions, setTokenOptions] = useState([]);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [summary, setSummary] = useState({
    total_calls: 0,
    net_quota: 0,
    net_amount: 0,
    currency: 'USD',
    total_prompt_tokens: 0,
    total_completion_tokens: 0,
  });

  const buildQueryParams = useCallback(
    (extra = {}) => {
      const params = { ...extra };
      if (Array.isArray(dateRange) && dateRange.length === 2 && dateRange[0] && dateRange[1]) {
        params.start_timestamp = Math.floor(new Date(dateRange[0]).getTime() / 1000);
        params.end_timestamp = Math.floor(new Date(dateRange[1]).getTime() / 1000);
      }
      if (tokenId) params.token_id = tokenId;
      if (tokenName.trim()) params.token_name = tokenName.trim();
      if (username.trim()) params.username = username.trim();
      if (modelName.trim()) params.model_name = modelName.trim();
      if (logType) params.type = logType;
      return params;
    },
    [dateRange, tokenId, tokenName, username, modelName, logType],
  );

  const fetchDetails = useCallback(
    async (targetPage = 1, targetSize = pageSize) => {
      setLoading(true);
      try {
        const res = await API.get('/api/billing/details', {
          params: buildQueryParams({ page: targetPage, page_size: targetSize }),
        });
        if (res.data?.success) {
          const d = res.data.data || {};
          setItems(Array.isArray(d.items) ? d.items : []);
          setTotal(d.total || 0);
          setPage(d.page || targetPage);
          setIsAdminUser(Boolean(d.is_admin));
          if (Array.isArray(d.tokens)) {
            setTokenOptions(d.tokens);
          }
          if (d.summary) {
            setSummary(d.summary);
          }
        } else {
          showError(res.data?.message || t('获取账单明细失败'));
        }
      } catch {
        showError(t('获取账单明细失败'));
      } finally {
        setLoading(false);
      }
    },
    [buildQueryParams, pageSize],
  );

  useEffect(() => {
    fetchDetails(1, pageSize);
  }, []);

  const handlePresetChange = (val) => {
    setPreset(val);
    setDateRange(getQuickTimeRange(val));
  };

  const handleReset = () => {
    const defRange = getQuickTimeRange('month');
    setPreset('month');
    setDateRange(defRange);
    setTokenId(undefined);
    setTokenName('');
    setUsername('');
    setModelName('');
    setLogType(0);
    setPage(1);
    setTimeout(() => {
      API.get('/api/billing/details', {
        params: {
          page: 1,
          page_size: pageSize,
          start_timestamp: Math.floor(defRange[0].getTime() / 1000),
          end_timestamp: Math.floor(defRange[1].getTime() / 1000),
        },
      }).then((res) => {
        if (res.data?.success) {
          const d = res.data.data || {};
          setItems(Array.isArray(d.items) ? d.items : []);
          setTotal(d.total || 0);
          if (d.summary) setSummary(d.summary);
        }
      });
    }, 0);
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await API.get('/api/billing/details/export', {
        params: buildQueryParams(),
        responseType: 'blob',
      });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      let filename = `billing_details_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`;
      const disp = res.headers?.['content-disposition'];
      if (disp) {
        const m = disp.match(/filename="?([^"]+)"?/i);
        if (m && m[1]) filename = m[1];
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showSuccess(t('Excel 账单明细已导出'));
    } catch {
      showError(t('导出 Excel 失败，请重试'));
    } finally {
      setExporting(false);
    }
  };

  const tokenSelectOptions = useMemo(
    () =>
      tokenOptions.map((tk) => ({
        value: tk.id,
        label: isAdminUser
          ? `${tk.name || t('未命名密钥')} (${tk.key_masked || '#' + tk.id}) - ${tk.username || ''}`
          : `${tk.name || t('未命名密钥')} (${tk.key_masked || '#' + tk.id})`,
      })),
    [tokenOptions, isAdminUser],
  );

  const columns = [
    {
      title: t('时间'),
      dataIndex: 'created_at',
      width: 170,
      render: (ts) => (ts ? dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
    {
      title: t('用户名称'),
      dataIndex: 'username',
      width: 120,
      render: (v) => <span className="font-medium text-slate-900">{v || '-'}</span>,
    },
    {
      title: t('密钥名称 / Key'),
      dataIndex: 'token_name',
      width: 210,
      render: (v, r) => (
        <div>
          <div className="font-medium text-slate-900">{v || (r.token_id ? t('密钥 #{{id}}', { id: r.token_id }) : '-')}</div>
          {r.key_masked && <div className="font-mono text-xs text-slate-500">{r.key_masked}</div>}
        </div>
      ),
    },
    {
      title: t('模型'),
      dataIndex: 'model_name',
      width: 180,
      render: (v) => (v ? <Tag color="blue" size="small">{v}</Tag> : '-'),
    },
    {
      title: t('类型'),
      dataIndex: 'type',
      width: 75,
      render: (v) =>
        v === 6 ? (
          <Tag color="green" size="small">{t('退还')}</Tag>
        ) : (
          <Tag color="orange" size="small">{t('消费')}</Tag>
        ),
    },
    {
      title: t('折扣'),
      dataIndex: 'discount_ratio',
      width: 110,
      render: (v) => <Tag color="amber" size="small">{formatDiscount(v, t)}</Tag>,
    },
    {
      title: t('Tokens (入 / 出)'),
      dataIndex: 'prompt_tokens',
      align: 'right',
      width: 150,
      render: (_, r) => (
        <span className="font-mono text-xs">
          {renderNumber(r.prompt_tokens || 0)} / {renderNumber(r.completion_tokens || 0)}
        </span>
      ),
    },
    {
      title: t('费用'),
      dataIndex: 'signed_quota',
      align: 'right',
      width: 130,
      render: (v) => (
        <span className={v < 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-sky-700'}>
          {v < 0 ? '-' : ''}
          {renderQuota(Math.abs(v || 0), 4)}
        </span>
      ),
    },
    {
      title: t('耗时'),
      dataIndex: 'use_time',
      align: 'right',
      width: 80,
      render: (v) => `${v || 0}s`,
    },
    {
      title: t('说明'),
      dataIndex: 'content',
      width: 240,
      render: (v) => (
        <Text ellipsis={{ showTooltip: true }} style={{ maxWidth: 220 }} type="tertiary" size="small">
          {v || '-'}
        </Text>
      ),
    },
  ];

  return (
    <div className="mt-[60px] px-1 pb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Title heading={4} className="!mb-0.5">
            {t('账单明细')}
          </Title>
          <Text type="tertiary" size="small">
            {t('按密钥、用户名称、模型及任意时间区间查询费用明细，支持导出标准 Excel (.xlsx) 报表')}
          </Text>
        </div>
        <div className="flex items-center gap-2">
          <Button
            icon={<RefreshCw size={15} />}
            loading={loading}
            onClick={() => fetchDetails(page, pageSize)}
          >
            {t('刷新')}
          </Button>
          <Button
            type="primary"
            theme="solid"
            icon={<Download size={15} />}
            loading={exporting}
            onClick={handleExportExcel}
          >
            {t('导出 Excel (.xlsx)')}
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg bg-white shadow-sm px-4 py-3.5" style={{ border: "1px solid #e5e9f0" }}>
          <div className="text-xs text-slate-500">{t('明细记录数')}</div>
          <div className="mt-1 text-xl font-bold text-slate-900">
            {renderNumber(summary.total_calls || 0)}
          </div>
        </div>
        <div className="rounded-lg bg-white shadow-sm px-4 py-3.5" style={{ border: "1px solid #e5e9f0" }}>
          <div className="text-xs text-slate-500">{t('时段净消耗费用')}</div>
          <div className="mt-1 text-xl font-bold text-sky-700">
            {renderQuota(summary.net_quota || 0, 4)}
          </div>
        </div>
        <div className="rounded-lg bg-white shadow-sm px-4 py-3.5" style={{ border: "1px solid #e5e9f0" }}>
          <div className="text-xs text-slate-500">{t('总输入 Tokens')}</div>
          <div className="mt-1 font-mono text-lg font-bold text-slate-900">
            {renderNumber(summary.total_prompt_tokens || 0)}
          </div>
        </div>
        <div className="rounded-lg bg-white shadow-sm px-4 py-3.5" style={{ border: "1px solid #e5e9f0" }}>
          <div className="text-xs text-slate-500">{t('总输出 Tokens')}</div>
          <div className="mt-1 font-mono text-lg font-bold text-slate-900">
            {renderNumber(summary.total_completion_tokens || 0)}
          </div>
        </div>
      </div>

      {/* Filter Bar + Table */}
      <div className="rounded-lg bg-white shadow-sm p-4" style={{ border: "1px solid #e5e9f0" }}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Select
            value={preset}
            onChange={handlePresetChange}
            style={{ width: 115 }}
            optionList={[
              { value: 'today', label: t('今日') },
              { value: 'yesterday', label: t('昨日') },
              { value: '7d', label: t('近 7 天') },
              { value: 'month', label: t('本月') },
              { value: 'lastmonth', label: t('上月') },
              { value: '30d', label: t('近 30 天') },
              { value: 'all', label: t('全部时间') },
            ]}
          />
          <DatePicker
            type="dateTimeRange"
            value={dateRange}
            onChange={(val) => {
              setPreset('custom');
              setDateRange(val);
            }}
            placeholder={[t('开始时间'), t('结束时间')]}
            style={{ width: 385 }}
          />
          <Select
            filter
            showClear
            value={tokenId}
            onChange={(v) => setTokenId(v)}
            optionList={tokenSelectOptions}
            placeholder={t('选择我的密钥')}
            style={{ width: 240 }}
          />
          <Input
            prefix={<Search size={14} />}
            value={tokenName}
            onChange={setTokenName}
            onEnterPress={() => fetchDetails(1, pageSize)}
            showClear
            placeholder={t('搜索密钥名称 / Key')}
            style={{ width: 185 }}
          />
          <Input
            value={username}
            onChange={setUsername}
            onEnterPress={() => fetchDetails(1, pageSize)}
            showClear
            placeholder={isAdminUser ? t('按用户名称查询') : t('按本人用户名查询')}
            style={{ width: 165 }}
          />
          <Input
            value={modelName}
            onChange={setModelName}
            onEnterPress={() => fetchDetails(1, pageSize)}
            showClear
            placeholder={t('按模型名称过滤')}
            style={{ width: 165 }}
          />
          <Select
            value={logType}
            onChange={setLogType}
            style={{ width: 110 }}
            optionList={[
              { value: 0, label: t('全部计费') },
              { value: 2, label: t('仅消费') },
              { value: 6, label: t('仅退还') },
            ]}
          />
          <Button type="primary" loading={loading} onClick={() => fetchDetails(1, pageSize)}>
            {t('查询')}
          </Button>
          <Button icon={<RotateCcw size={14} />} onClick={handleReset}>
            {t('重置')}
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={items}
          rowKey="id"
          loading={loading}
          size="small"
          scroll={{ x: 1320 }}
          pagination={{
            currentPage: page,
            pageSize,
            total,
            showSizeChanger: true,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
              fetchDetails(p, ps);
            },
          }}
          empty={t('所选时间与条件下暂无账单明细')}
        />
      </div>
    </div>
  );
};

export default BillingDetail;
