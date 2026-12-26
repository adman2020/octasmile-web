import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  DatePicker,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
} from '@douyinfe/semi-ui';
import { Building2, CheckCircle2, Copy, Download, QrCode, RefreshCw, RotateCcw, Search, Wallet } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import dayjs from 'dayjs';
import { API, copy, isAdmin, renderQuota, showError, showSuccess } from '../../helpers';

const { Title, Text } = Typography;

// 存储翻译 key；渲染时由组件内的 t() 翻译
const PAYMENT_METHOD_KEYS = {
  wxpay: '微信',
  wechat: '微信',
  WECHAT_NATIVE: '微信',
  alipay: '支付宝',
  stripe: 'Stripe',
  creem: 'Creem',
  waffo: 'Waffo',
  corporate: '对公打款',
  redemption: '兑换码',
};

const renderOrderStatus = (status, t) => {
  const s = String(status || '').toLowerCase();
  if (s === 'success') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
        <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
        {t("成功")}
      </span>
    );
  }
  if (s === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
        <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
        {t("待支付")}
      </span>
    );
  }
  if (s === 'closed' || s === 'expired') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-500">
        <span className="inline-block h-2 w-2 rounded-full bg-slate-400" />
        {t("已关闭")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-red-600">
      <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
      {t("失败")}
    </span>
  );
};

const renderCorpStatus = (status, t) => {
  switch (Number(status)) {
    case 1:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
          {t("已入账")}
        </span>
      );
    case 2:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm text-red-600">
          <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
          {t("已驳回")}
        </span>
      );
    case 4:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm text-blue-600">
          <span className="inline-block h-2 w-2 rounded-full bg-blue-500" />
          {t("待审核")}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
          {t("待打款")}
        </span>
      );
  }
};

const formatUsdAmount = (val) => {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return '$0.00';
  if (n < 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
};

const formatCreditedNumber = (record) => {
  if (record.credited_amount && Number(record.credited_amount) > 0) {
    return formatUsdAmount(record.credited_amount);
  }
  if (record.payment_provider === 'mld' && record.money > 0) {
    return formatUsdAmount(record.money);
  }
  if (record.amount && Number(record.amount) > 0) {
    return formatUsdAmount(record.amount);
  }
  return '$0.00';
};

const Recharge = () => {
  const { t } = useTranslation();
  const adminRole = isAdmin();

  const [userQuota, setUserQuota] = useState(0);
  const [mldConfig, setMldConfig] = useState({
    enabled: false,
    configured: false,
    unit_price: 6.71,
    exchange_rate: 6.71,
    min_amount: 1.0,
    quick_amounts: [10, 50, 99.8, 100, 500, 1000],
  });
  const [amountYuan, setAmountYuan] = useState(100);
  const [creatingOrder, setCreatingOrder] = useState(false);

  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const [countdownSec, setCountdownSec] = useState(900);
  const [syncingStatus, setSyncingStatus] = useState(false);
  const [paidSuccess, setPaidSuccess] = useState(false);
  const pollTimerRef = useRef(null);
  const cdTimerRef = useRef(null);

  const [corpModalVisible, setCorpModalVisible] = useState(false);
  const [corpAmount, setCorpAmount] = useState(1000);
  const [corpContactName, setCorpContactName] = useState('');
  const [corpContactInfo, setCorpContactInfo] = useState('');
  const [corpSubmitting, setCorpSubmitting] = useState(false);

  const [billTab, setBillTab] = useState('online');
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [timePreset, setTimePreset] = useState('all');
  const [dateRange, setDateRange] = useState(null);
  const [topups, setTopups] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [pageSummary, setPageSummary] = useState(null);
  const [overallSummary, setOverallSummary] = useState(null);
  const [completingTradeNo, setCompletingTradeNo] = useState('');

  const [corpRows, setCorpRows] = useState([]);
  const [corpTotal, setCorpTotal] = useState(0);
  const [corpPage, setCorpPage] = useState(1);
  const [corpLoading, setCorpLoading] = useState(false);

  const loadAccountAndConfig = useCallback(async () => {
    try {
      const [uRes, cfgRes] = await Promise.all([
        API.get('/api/user/self').catch(() => null),
        API.get('/api/topup/mld/config').catch(() => null),
      ]);
      if (uRes?.data?.success && uRes.data.data) {
        setUserQuota(uRes.data.data.quota || 0);
      }
      if (cfgRes?.data?.success && cfgRes.data.data) {
        setMldConfig((prev) => ({ ...prev, ...cfgRes.data.data }));
      }
    } catch {
      // ignore
    }
  }, []);

  const buildBillFilterParams = useCallback(
    (kw = keyword, st = statusFilter, dr = dateRange) => {
      const params = {};
      if (kw && kw.trim()) params.keyword = kw.trim();
      if (st) params.status = st;
      if (Array.isArray(dr) && dr.length === 2 && dr[0] && dr[1]) {
        params.start_timestamp = Math.floor(dayjs(dr[0]).valueOf() / 1000);
        params.end_timestamp = Math.floor(dayjs(dr[1]).valueOf() / 1000);
      }
      return params;
    },
    [keyword, statusFilter, dateRange],
  );

  const loadTopups = useCallback(
    async (targetPage = page, targetSize = pageSize, kw = keyword, st = statusFilter, dr = dateRange) => {
      setLoading(true);
      try {
        const base = adminRole ? '/api/user/topup' : '/api/user/topup/self';
        const res = await API.get(base, {
          params: { p: targetPage, page_size: targetSize, ...buildBillFilterParams(kw, st, dr) },
        });
        if (res.data?.success) {
          const d = res.data.data || {};
          setTopups(Array.isArray(d.items) ? d.items : []);
          setTotal(d.total || 0);
          setPageSummary(d.page_summary || null);
          setOverallSummary(d.summary || null);
        } else {
          showError(res.data?.message || t('获取充值账单失败'));
        }
      } catch {
        showError(t('获取充值账单失败'));
      } finally {
        setLoading(false);
      }
    },
    [adminRole, page, pageSize, keyword, statusFilter, dateRange, buildBillFilterParams],
  );

  const handleBillPresetChange = (val) => {
    setTimePreset(val);
    const now = dayjs();
    let nextRange = null;
    if (val === 'today') nextRange = [now.startOf('day').toDate(), now.endOf('day').toDate()];
    else if (val === 'yesterday') { const y = now.subtract(1, 'day'); nextRange = [y.startOf('day').toDate(), y.endOf('day').toDate()]; }
    else if (val === '7d') nextRange = [now.subtract(6, 'day').startOf('day').toDate(), now.endOf('day').toDate()];
    else if (val === 'month') nextRange = [now.startOf('month').toDate(), now.endOf('day').toDate()];
    else if (val === '30d') nextRange = [now.subtract(29, 'day').startOf('day').toDate(), now.endOf('day').toDate()];
    else if (val === 'custom') nextRange = dateRange;
    setDateRange(nextRange);
    setPage(1);
  };

  const handleExportBillsExcel = async () => {
    setExporting(true);
    try {
      const res = await API.get('/api/user/topup/export', { params: buildBillFilterParams(), responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      let filename = `topup_bills_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`;
      const disp = res.headers?.['content-disposition'];
      if (disp) { const m = disp.match(/filename="?([^"]+)"?/i); if (m && m[1]) filename = m[1]; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click();
      document.body.removeChild(a); URL.revokeObjectURL(url);
      showSuccess(t('充值账单 Excel 已导出'));
    } catch {
      showError(t('导出 Excel 失败'));
    } finally {
      setExporting(false);
    }
  };

  const loadCorporateTopups = useCallback(
    async (targetPage = corpPage) => {
      setCorpLoading(true);
      try {
        const endpoint = adminRole
          ? '/api/admin/corporate-topup'
          : '/api/corporate-topup/self';
        const res = await API.get(endpoint, {
          params: adminRole ? { p: targetPage, page_size: 10 } : undefined,
        });
        if (res.data?.success) {
          const list = Array.isArray(res.data.data) ? res.data.data : [];
          setCorpRows(list);
          setCorpTotal(res.data.total ?? list.length);
        }
      } catch {
        setCorpRows([]);
      } finally {
        setCorpLoading(false);
      }
    },
    [adminRole, corpPage],
  );

  useEffect(() => {
    loadAccountAndConfig();
  }, [loadAccountAndConfig]);

  useEffect(() => {
    loadTopups(page, pageSize, keyword, statusFilter, dateRange);
  }, [page, pageSize, keyword, statusFilter, dateRange]);

  useEffect(() => {
    if (billTab === 'corporate') {
      loadCorporateTopups(corpPage);
    }
  }, [billTab, corpPage]);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (cdTimerRef.current) {
      clearInterval(cdTimerRef.current);
      cdTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const checkOrderStatus = useCallback(
    async (outTradeNo, syncUpstream = false) => {
      try {
        const res = await API.get('/api/topup/mld/status', {
          params: { out_trade_no: outTradeNo, sync: syncUpstream ? '1' : '0' },
        });
        if (res.data?.success && res.data.data) {
          const st = res.data.data.status;
          if (st === 'success') {
            stopPolling();
            setPaidSuccess(true);
            showSuccess(t('充值成功，额度已自动到账！'));
            loadAccountAndConfig();
            loadTopups(1, pageSize, keyword);
          } else if (st === 'closed' || st === 'expired') {
            stopPolling();
            showError(t('订单已关闭或过期，请重新发起充值'));
          }
          return st;
        }
      } catch {
        // ignore transient poll error
      }
      return 'pending';
    },
    [stopPolling, loadAccountAndConfig, loadTopups, pageSize, keyword],
  );

  const handleCreateMldOrder = async () => {
    const num = Number(amountYuan);
    if (!Number.isFinite(num) || num < (mldConfig.min_amount || 1)) {
      showError(t('充值金额不能低于 ¥{{min}}', { min: Number(mldConfig.min_amount || 1).toFixed(2) }));
      return;
    }
    setCreatingOrder(true);
    try {
      const res = await API.post('/api/topup/mld/create', {
        amount_yuan: num,
        pay_type: 'WECHAT_NATIVE',
      });
      if (res.data?.success && res.data.data) {
        const ord = res.data.data;
        setActiveOrder(ord);
        setPaidSuccess(false);
        setCountdownSec(ord.expire_seconds || 900);
        setQrModalVisible(true);
        loadTopups(1, pageSize, keyword);

        stopPolling();
        pollTimerRef.current = setInterval(() => {
          checkOrderStatus(ord.out_trade_no, true);
        }, 5000);
        cdTimerRef.current = setInterval(() => {
          setCountdownSec((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
      } else {
        showError(res.data?.message || t('发起支付失败'));
      }
    } catch (e) {
      showError(e?.response?.data?.message || t('发起支付失败'));
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleCloseActiveOrder = async () => {
    if (!activeOrder?.out_trade_no) {
      setQrModalVisible(false);
      return;
    }
    stopPolling();
    if (!paidSuccess) {
      try {
        await API.post('/api/topup/mld/close', { out_trade_no: activeOrder.out_trade_no });
        showSuccess(t('已关闭未支付订单'));
        loadTopups(page, pageSize, keyword);
      } catch {
        // ignore
      }
    }
    setQrModalVisible(false);
  };

  const handleManualComplete = async (tradeNo) => {
    setCompletingTradeNo(tradeNo);
    try {
      const res = await API.post('/api/user/topup/complete', { trade_no: tradeNo });
      if (res.data?.success) {
        showSuccess(t('订单 {{tradeNo}} 补单成功，已入账', { tradeNo }));
        loadAccountAndConfig();
        loadTopups(page, pageSize, keyword);
      } else {
        showError(res.data?.message || t('补单失败'));
      }
    } catch (e) {
      showError(e?.response?.data?.message || t('补单失败'));
    } finally {
      setCompletingTradeNo('');
    }
  };

  const handleCreateCorporate = async () => {
    if (!corpAmount || Number(corpAmount) < 100) {
      showError(t('对公打款最低金额为 ¥100'));
      return;
    }
    if (!corpContactName.trim() || !corpContactInfo.trim()) {
      showError(t('请填写联系人和联系方式'));
      return;
    }
    setCorpSubmitting(true);
    try {
      const res = await API.post('/api/corporate-topup', {
        amount: Number(corpAmount),
        contact_name: corpContactName.trim(),
        contact_info: corpContactInfo.trim(),
      });
      if (res.data?.success) {
        showSuccess(t('对公打款申请已提交，请联系财务审核入账'));
        setCorpModalVisible(false);
        setCorpContactName('');
        setCorpContactInfo('');
        setBillTab('corporate');
        loadCorporateTopups(1);
      } else {
        showError(res.data?.message || t('提交失败'));
      }
    } catch (e) {
      showError(e?.response?.data?.message || t('提交失败'));
    } finally {
      setCorpSubmitting(false);
    }
  };

  const handleCorpAdminAction = async (id, action) => {
    try {
      const res = await API.post(`/api/admin/corporate-topup/${id}/${action}`, {});
      if (res.data?.success) {
        showSuccess(action === 'confirm' ? t('已确认入账') : t('已驳回申请'));
        loadCorporateTopups(corpPage);
      } else {
        showError(res.data?.message || t('操作失败'));
      }
    } catch {
      showError(t('操作失败'));
    }
  };

  const activeExchangeRate = Number(mldConfig.exchange_rate || mldConfig.unit_price || 7.2);

  const estimatedCredit = useMemo(() => {
    const num = Number(amountYuan);
    const rate = activeExchangeRate;
    if (!Number.isFinite(num) || num <= 0 || rate <= 0) return '$0.00';
    const val = num / rate;
    return formatUsdAmount(val);
  }, [amountYuan, activeExchangeRate]);

  const onlineColumns = [
    { title: t('用户ID'), dataIndex: 'user_id', width: 85 },
    { title: t('用户名'), dataIndex: 'username', width: 140, render: (v) => v || '-' },
    {
      title: t('订单号'),
      dataIndex: 'trade_no',
      width: 260,
      render: (v) => (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-800">
          <span>{v}</span>
          <button
            type="button"
            title={t("复制订单号")}
            className="inline-flex cursor-pointer items-center border-0 bg-transparent p-0 text-blue-600 hover:text-blue-700"
            onClick={async () => {
              await copy(v);
              showSuccess(t('订单号已复制'));
            }}
          >
            <Copy size={13} />
          </button>
        </span>
      ),
    },
    {
      title: t('支付方式'),
      dataIndex: 'payment_method',
      width: 100,
      render: (v) => (PAYMENT_METHOD_KEYS[v] ? t(PAYMENT_METHOD_KEYS[v]) : v || t('微信')),
    },
    {
      title: t('支付金额'),
      dataIndex: 'money',
      width: 110,
      render: (v) => (
        <span className="font-medium text-red-500">¥{Number(v || 0).toFixed(2)}</span>
      ),
    },
    {
      title: t('实付金额'),
      dataIndex: 'actual_paid',
      width: 110,
      render: (v, r) => (
        <span className="font-medium text-red-500">
          ¥{Number(v > 0 ? v : r.money || 0).toFixed(2)}
        </span>
      ),
    },
    {
      title: t('到账额度'),
      dataIndex: 'credited_amount',
      width: 110,
      render: (_, r) => (
        <span className="font-medium text-emerald-600">{formatCreditedNumber(r)}</span>
      ),
    },
    { title: t('状态'), dataIndex: 'status', width: 100, render: (v) => renderOrderStatus(v, t) },
    {
      title: t('备注'),
      dataIndex: 'remark',
      width: 160,
      render: (v) => (
        <Text ellipsis={{ showTooltip: true }} style={{ maxWidth: 145 }} type="tertiary" size="small">
          {v || '-'}
        </Text>
      ),
    },
    ...(adminRole
      ? [
          {
            title: t('操作'),
            width: 100,
            render: (_, r) =>
              r.status === 'pending' ? (
                <Popconfirm
                  title={t("确认对该订单执行补单入账？")}
                  content={t('订单号：{{tradeNo}}，确认收款后将直接为该用户增加额度。', { tradeNo: r.trade_no })}
                  onConfirm={() => handleManualComplete(r.trade_no)}
                >
                  <Button
                    size="small"
                    type="primary"
                    theme="solid"
                    loading={completingTradeNo === r.trade_no}
                    style={{ borderRadius: 999, padding: '0 14px', height: 26 }}
                  >
                    {t("补单")}
                  </Button>
                </Popconfirm>
              ) : null,
          },
        ]
      : []),
    {
      title: t('创建时间'),
      dataIndex: 'create_time',
      width: 170,
      render: (ts) => (ts ? dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
  ];

  const corpColumns = [
    { title: t('用户ID'), dataIndex: 'user_id', width: 85 },
    { title: t('用户名'), dataIndex: 'username', width: 130, render: (v) => v || '-' },
    { title: t('申请编号'), dataIndex: 'id', width: 110, render: (v) => `CORP-${v}` },
    {
      title: t('打款金额'),
      dataIndex: 'amount',
      width: 120,
      render: (v) => <span className="font-medium text-red-500">¥{Number(v || 0).toFixed(2)}</span>,
    },
    { title: t('状态'), dataIndex: 'status', width: 100, render: (v) => renderCorpStatus(v, t) },
    { title: t('驳回原因'), dataIndex: 'reject_reason', render: (v) => v || '-' },
    ...(adminRole
      ? [
          {
            title: t('操作'),
            width: 160,
            render: (_, r) =>
              Number(r.status) === 0 || Number(r.status) === 4 ? (
                <Space spacing="tight">
                  <Popconfirm
                    title={t("确认已收到该笔对公打款并入账？")}
                    onConfirm={() => handleCorpAdminAction(r.id, 'confirm')}
                  >
                    <Button size="small" type="primary" theme="solid">
                      {t("确认入账")}
                    </Button>
                  </Popconfirm>
                  <Popconfirm
                    title={t("确认驳回该笔申请？")}
                    onConfirm={() => handleCorpAdminAction(r.id, 'reject')}
                  >
                    <Button size="small" type="danger" theme="light">
                      {t("驳回")}
                    </Button>
                  </Popconfirm>
                </Space>
              ) : null,
          },
        ]
      : []),
    {
      title: t('创建时间'),
      dataIndex: 'create_time',
      width: 170,
      render: (ts) => (ts ? dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss') : '-'),
    },
  ];

  const formatCountdown = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="mt-[60px] px-1 pb-6 space-y-4">
      <div className="rounded-lg bg-white p-5 shadow-sm" style={{ border: '1px solid #e5e9f0' }}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Wallet size={20} className="text-blue-600" />
            <Title heading={4} className="!mb-0">
              {t("余额充值")}
            </Title>
            <Tag color="blue" size="small">
              {t("微信扫码即时到账")}
            </Tag>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-500">{t("当前可用余额：")}</span>
            <span className="text-lg font-bold text-emerald-600">
              {renderQuota(userQuota, 2)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          {(mldConfig.quick_amounts || [10, 50, 99.8, 100, 500, 1000]).map((amt) => {
            const active = Math.abs(Number(amountYuan) - amt) < 1e-6;
            return (
              <Button
                key={amt}
                size="default"
                theme={active ? 'solid' : 'light'}
                type={active ? 'primary' : 'tertiary'}
                onClick={() => setAmountYuan(amt)}
              >
                ¥{amt}
              </Button>
            );
          })}
          <div className="flex items-center gap-2 ml-1">
            <Text type="tertiary" size="small">{t("自定义金额(¥)：")}</Text>
            <InputNumber
              min={mldConfig.min_amount || 1}
              max={100000}
              precision={2}
              value={amountYuan}
              onChange={(v) => setAmountYuan(v)}
              style={{ width: 130 }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-5 text-sm">
            <span>
              {t('支付金额：')}<strong className="text-base text-red-500">¥{Number(amountYuan || 0).toFixed(2)}</strong>
            </span>
            <span>
              {t('预计到账额度（美元）：')}<strong className="text-base text-emerald-600">{estimatedCredit}</strong>
            </span>
            <span className="text-xs text-slate-500">
              {t('当前汇率：1 USD = ¥{{rate}}', { rate: activeExchangeRate })}
            </span>
            {!mldConfig.enabled && (
              <Tag color="orange" size="small">
                {t("码立得支付未启用（请在系统设置 → 支付设置 → 码立得支付配置）")}
              </Tag>
            )}
          </div>
          <Space>
            <Button icon={<Building2 size={15} />} onClick={() => setCorpModalVisible(true)}>
              {t("对公打款")}
            </Button>
            <Button
              type="primary"
              theme="solid"
              icon={<QrCode size={15} />}
              loading={creatingOrder}
              onClick={handleCreateMldOrder}
            >
              {t("微信扫码充值")}
            </Button>
          </Space>
        </div>
      </div>

      <div className="rounded-lg bg-white p-5 shadow-sm" style={{ border: '1px solid #e5e9f0' }}>
        <div className="flex items-center justify-between mb-2">
          <Title heading={5} className="!mb-0">
            {t("充值账单")}
          </Title>
          <Button
            size="small"
            theme="borderless"
            icon={<RefreshCw size={14} />}
            loading={loading || corpLoading}
            onClick={() => {
              loadAccountAndConfig();
              if (billTab === 'online') loadTopups(page, pageSize, keyword);
              else loadCorporateTopups(corpPage);
            }}
          >
            {t("刷新")}
          </Button>
        </div>

        <Tabs type="line" activeKey={billTab} onChange={setBillTab} className="mb-3">
          <Tabs.TabPane itemKey="online" tab={t("在线充值")} />
          <Tabs.TabPane
            itemKey="corporate"
            tab={
              <span className="inline-flex items-center gap-1">
                <Building2 size={14} />
                {t("对公打款")}
              </span>
            }
          />
        </Tabs>

        {billTab === 'online' ? (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Input
                prefix={<Search size={15} className="text-slate-400" />}
                value={keyword}
                onChange={(v) => { setKeyword(v); setPage(1); }}
                showClear
                placeholder={adminRole ? t('搜索订单号 / 用户名称') : t('订单号')}
                style={{ width: 220 }}
              />
              <Select
                value={timePreset}
                onChange={handleBillPresetChange}
                style={{ width: 112 }}
                optionList={[
                  { value: 'all', label: t('全部时间') }, { value: 'today', label: t('今日') }, { value: 'yesterday', label: t('昨日') },
                  { value: '7d', label: t('近 7 天') }, { value: 'month', label: t('本月') }, { value: '30d', label: t('近 30 天') }, { value: 'custom', label: t('自定义') },
                ]}
              />
              <DatePicker
                type="dateTimeRange"
                value={dateRange}
                onChange={(val) => {
                  if (!val || val.length !== 2 || !val[0] || !val[1]) { setDateRange(null); setTimePreset('all'); }
                  else { setDateRange(val); setTimePreset('custom'); }
                  setPage(1);
                }}
                placeholder={[t('开始时间'), t('结束时间')]}
                style={{ width: 350 }}
              />
              <Select
                value={statusFilter}
                onChange={(v) => { setStatusFilter(v || ''); setPage(1); }}
                style={{ width: 112 }}
                optionList={[
                  { value: '', label: t('全部状态') }, { value: 'success', label: t('成功') }, { value: 'pending', label: t('待支付') },
                  { value: 'closed', label: t('已关闭') }, { value: 'failed', label: t('失败') },
                ]}
              />
              <Button icon={<RotateCcw size={14} />} type="tertiary" theme="light" onClick={() => { setKeyword(''); setStatusFilter(''); setTimePreset('all'); setDateRange(null); setPage(1); }}>{t("重置")}</Button>
              {adminRole && (
                <Button type="primary" theme="solid" icon={<Download size={14} />} loading={exporting} onClick={handleExportBillsExcel}>{t("导出 Excel")}</Button>
              )}
            </div>

            {pageSummary && (
              <div className="mb-3 rounded-lg px-3.5 py-2.5 text-xs flex flex-col gap-1.5" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <span className="font-semibold text-slate-700">{t('本页汇总（第 {{page}} 页）：', { page })}</span>
                  <span className="text-slate-600">{t('订单数')} <strong className="text-slate-900">{pageSummary.count}</strong> {t('笔（成功')} <strong className="text-emerald-600">{pageSummary.success_count}</strong> {t('笔）')}</span>
                  <span className="text-slate-600">{t("支付金额 ")}<strong className="text-red-500">¥{Number(pageSummary.total_money || 0).toFixed(2)}</strong></span>
                  <span className="text-slate-600">{t("实付金额 ")}<strong className="text-red-500">¥{Number(pageSummary.total_actual_paid || 0).toFixed(2)}</strong></span>
                  <span className="text-slate-600">{t("成功实付 ")}<strong className="text-emerald-700">¥{Number(pageSummary.success_actual_paid || 0).toFixed(2)}</strong></span>
                  <span className="text-slate-600">{t("成功到账 ")}<strong className="text-emerald-600">{formatUsdAmount(pageSummary.success_credited_amount)}</strong></span>
                </div>
                {overallSummary && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 border-t border-slate-200/80">
                    <span className="font-semibold text-slate-700">{t("筛选总计（全部页）：")}</span>
                    <span className="text-slate-600">{t('共')} <strong className="text-slate-900">{overallSummary.count}</strong> {t('笔（成功')} <strong className="text-emerald-600">{overallSummary.success_count}</strong> {t('笔）')}</span>
                    <span className="text-slate-600">{t("总支付 ")}<strong className="text-red-500">¥{Number(overallSummary.total_money || 0).toFixed(2)}</strong></span>
                    <span className="text-slate-600">{t("成功实付 ")}<strong className="text-emerald-700">¥{Number(overallSummary.success_actual_paid || 0).toFixed(2)}</strong></span>
                    <span className="text-slate-600">{t("成功到账 ")}<strong className="text-emerald-600">{formatUsdAmount(overallSummary.success_credited_amount)}</strong></span>
                  </div>
                )}
              </div>
            )}

            <Table
              columns={onlineColumns}
              dataSource={topups}
              rowKey="id"
              loading={loading}
              size="middle"
              scroll={{ x: 1180 }}
              pagination={{
                currentPage: page,
                pageSize,
                total,
                showSizeChanger: true,
                pageSizeOpts: [10, 20, 50],
                showTotal: true,
                formatPageText: (info) =>
                  t('显示第 {{start}} 条-第 {{end}} 条，共 {{total}} 条', { start: info.currentStart, end: info.currentEnd, total: info.total }),
                onChange: (p, ps) => {
                  setPage(p);
                  setPageSize(ps);
                },
              }}
              empty={t("暂无充值记录")}
            />
          </>
        ) : (
          <Table
            columns={corpColumns}
            dataSource={corpRows}
            rowKey="id"
            loading={corpLoading}
            size="middle"
            scroll={{ x: 900 }}
            pagination={{
              currentPage: corpPage,
              pageSize: 10,
              total: corpTotal,
              onChange: (p) => setCorpPage(p),
            }}
            empty={t("暂无对公打款记录")}
          />
        )}
      </div>

      <Modal
        title={t("微信扫码支付")}
        visible={qrModalVisible}
        onCancel={() => {
          stopPolling();
          setQrModalVisible(false);
        }}
        footer={null}
        width={420}
        centered
      >
        {paidSuccess ? (
          <div className="flex flex-col items-center py-6 text-center space-y-3">
            <CheckCircle2 size={54} className="text-emerald-500" />
            <Title heading={4} className="!mb-0">
              {t("充值成功")}
            </Title>
            <Text type="secondary">
              {t('实付 ¥{{amount}}，已自动入账', { amount: Number(activeOrder?.amount_yuan || 0).toFixed(2) })}{' '}
              <strong className="text-emerald-600">{formatUsdAmount(activeOrder?.credited_amount)}</strong>
            </Text>
            <Button
              type="primary"
              theme="solid"
              onClick={() => setQrModalVisible(false)}
              style={{ marginTop: 8 }}
            >
              {t("完成")}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-3 py-2">
            <div className="text-sm text-slate-600">
              {t('请使用')} <strong>{t('微信')}</strong> {t('扫描下方二维码完成支付')}
            </div>
            <div className="text-2xl font-bold text-red-500">
              ¥{Number(activeOrder?.amount_yuan || 0).toFixed(2)}
            </div>
            <div className="text-xs text-slate-500">
              {t('预计入账')} <strong className="text-emerald-600">{formatUsdAmount(activeOrder?.credited_amount)}</strong>
              {t('（汇率 1 USD = ¥{{rate}}）', { rate: Number(activeOrder?.exchange_rate || activeExchangeRate) })}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              {activeOrder?.qr_code_image ? (
                <img src={activeOrder.qr_code_image} alt={t("微信支付二维码")} className="h-52 w-52 block" />
              ) : activeOrder?.code_url ? (
                <QRCodeSVG value={activeOrder.code_url} size={208} />
              ) : (
                <div className="flex h-52 w-52 items-center justify-center text-xs text-slate-400">
                  {t("未返回二维码链接")}
                </div>
              )}
            </div>
            <div className="text-xs text-slate-500 space-y-1 text-center">
              <div>
                {t('订单号：')}<span className="font-mono">{activeOrder?.out_trade_no}</span>
              </div>
              <div>{t('二维码剩余有效期：')}{formatCountdown(countdownSec)}</div>
            </div>
            <div className="flex w-full justify-center gap-2 pt-2">
              <Button
                type="primary"
                theme="solid"
                loading={syncingStatus}
                onClick={async () => {
                  if (!activeOrder?.out_trade_no) return;
                  setSyncingStatus(true);
                  const st = await checkOrderStatus(activeOrder.out_trade_no, true);
                  setSyncingStatus(false);
                  if (st === 'pending') {
                    showError(t('暂未收到支付成功结果，若刚付款请稍等几秒再试'));
                  }
                }}
              >
                {t("我已支付，查询结果")}
              </Button>
              <Button type="tertiary" onClick={handleCloseActiveOrder}>
                {t("取消订单")}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title={t("提交对公打款申请")}
        visible={corpModalVisible}
        onCancel={() => setCorpModalVisible(false)}
        onOk={handleCreateCorporate}
        confirmLoading={corpSubmitting}
        okText={t("提交申请")}
        width={440}
      >
        <div className="space-y-3 py-1">
          <div>
            <div className="mb-1 text-xs text-slate-600">{t("打款金额（最低 ¥100）")}</div>
            <InputNumber
              min={100}
              precision={2}
              value={corpAmount}
              onChange={(v) => setCorpAmount(v)}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <div className="mb-1 text-xs text-slate-600">{t("联系人姓名")}</div>
            <Input
              value={corpContactName}
              onChange={setCorpContactName}
              placeholder={t("请输入财务/对接人姓名")}
            />
          </div>
          <div>
            <div className="mb-1 text-xs text-slate-600">{t("联系方式（手机或邮箱）")}</div>
            <Input
              value={corpContactInfo}
              onChange={setCorpContactInfo}
              placeholder={t("请输入手机号或邮箱")}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Recharge;
