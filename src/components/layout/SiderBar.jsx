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

import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getLucideIcon } from '../../helpers/render';
import { ChevronLeft } from 'lucide-react';
import { useSidebarCollapsed } from '../../hooks/common/useSidebarCollapsed';
import { useSidebar } from '../../hooks/common/useSidebar';
import { useMinimumLoadingTime } from '../../hooks/common/useMinimumLoadingTime';
import { isAdmin, isRoot, showError } from '../../helpers';
import SkeletonWrapper from './components/SkeletonWrapper';

import { Nav, Divider, Button, Tooltip } from '@douyinfe/semi-ui';

const routerMap = {
  home: '/',
  channel: '/console/channel',
  token: '/console/token',
  redemption: '/console/redemption',
  topup: '/console/topup',
  user: '/console/user',
  subscription: '/console/subscription',
  log: '/console/log',
  task: '/console/task',
  setting: '/console/setting',
  about: '/about',
  detail: '/console',
  pricing: '/pricing',
  models: '/console/models',
  playground: '/console/playground',
  personal: '/console/personal',
  costAnalysis: '/console/cost-analysis',
  costPricing: '/console/cost-pricing',
  reconciliation: '/console/reconciliation',
  adminToken: '/console/admin-tokens',
  billing: '/console/billing',
  billingDetail: '/console/billing-detail',
  recharge: '/console/recharge',
  agentsCenter: '/console/agents',
  agentsTextToImage: '/console/agents/text-to-image',
  agentsTextToVideo: '/console/agents/text-to-video',
  agentsImageEdit: '/console/agents/image-edit',
  agentsAssistant: '/console/agents/assistant',
  agentsOpenMontage: '/console/agents/openmontage',
  videoAssistant: '/console/video-assistant',
  devToken: '/console/token',
  devBilling: '/console/billing',
  devPlayground: '/console/playground',
  agentManagement: '/console/agents',
  businessCooperation: '/console/business',
  modelSquare: '/console/model-square',
};

const SiderBar = ({ onNavigate = () => {} }) => {
  const { t } = useTranslation();
  const [collapsed, toggleCollapsed] = useSidebarCollapsed();
  const {
    isModuleVisible,
    hasSectionVisibleModules,
    loading: sidebarLoading,
  } = useSidebar();

  const showSkeleton = useMinimumLoadingTime(sidebarLoading, 200);

  const [selectedKeys, setSelectedKeys] = useState(['home']);
  const [chatItems, setChatItems] = useState([]);
  const [openedKeys, setOpenedKeys] = useState([]);
  const location = useLocation();
  const navigate = useNavigate();
  const [routerMapState, setRouterMapState] = useState(routerMap);
  const enterpriseAccount = isAdmin();
  const rootAccount = isRoot();
  const accountModeLabel = enterpriseAccount ? t('企业账号') : t('个人账号');
  const accountModeDescription = enterpriseAccount
    ? t('已开启企业级高级配置与管理功能')
    : t('已自动隐藏高级配置，仅展示日常使用功能');

  const workspaceItems = useMemo(() => {
    const items = [
      {
        text: t('数据看板'),
        itemKey: 'detail',
        to: '/detail',
        className:
          localStorage.getItem('enable_data_export') === 'true'
            ? ''
            : 'tableHiddle',
      },
      {
        text: t('账单管理'),
        itemKey: 'billing',
        to: '/billing',
      },
      {
        text: t('账单明细'),
        itemKey: 'billingDetail',
        to: '/console/billing-detail',
      },
      {
        text: t('充值'),
        itemKey: 'recharge',
        to: '/console/recharge',
      },
      {
        text: t('密钥管理'),
        itemKey: 'token',
        to: '/token',
      },
      {
        text: t('使用日志'),
        itemKey: 'log',
        to: '/log',
      },
      {
        text: t('任务日志'),
        itemKey: 'task',
        to: '/task',
      },
      {
        text: t('模型广场'),
        itemKey: 'modelSquare',
        to: '/model-square',
      },
    ];

    // 根据配置过滤项目
    const filteredItems = items.filter((item) => {
      const configVisible = isModuleVisible('console', item.itemKey);
      return configVisible && item.className !== 'tableHiddle';
    });

    return filteredItems;
  }, [
    localStorage.getItem('enable_data_export'),
    localStorage.getItem('enable_drawing'),
    localStorage.getItem('enable_task'),
    enterpriseAccount,
    t,
    isModuleVisible,
  ]);

  const financeItems = useMemo(() => {
    const items = [
      {
        text: t('账户财务'),
        itemKey: 'topup',
        to: '/topup',
      },
      {
        text: t('账户设置'),
        itemKey: 'personal',
        to: '/personal',
      },
    ];

    // 根据配置过滤项目
    const filteredItems = items.filter((item) => {
      const configVisible = isModuleVisible('personal', item.itemKey);
      return configVisible;
    });

    return filteredItems;
  }, [t, isModuleVisible]);

  const adminItems = useMemo(() => {
    const items = [
      {
        text: t('供应商'),
        description: t('配置模型供应商、API 上游与备用通道，企业管理员使用。'),
        itemKey: 'channel',
        to: '/channel',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('订阅管理'),
        description: t('配置订阅套餐、价格与折扣，管理用户订阅。'),
        itemKey: 'subscription',
        to: '/console/subscription',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('模型管理'),
        description: t('维护可调用模型列表、模型分组与展示策略。'),
        itemKey: 'models',
        to: '/console/models',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('兑换码管理'),
        description: t('创建和核销充值兑换码，适合运营活动或企业发放。'),
        itemKey: 'redemption',
        to: '/redemption',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('用户管理'),
        description: t('查看用户、额度、状态与账号权限。'),
        itemKey: 'user',
        to: '/user',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('密钥管理'),
        description: t('跨用户管理自建密钥、分配具体用户组与按模型设置密钥计费折扣。'),
        itemKey: 'adminToken',
        to: '/console/admin-tokens',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('成本分析'),
        description: t('按模型、渠道、日期分析企业整体调用成本。'),
        itemKey: 'costAnalysis',
        to: '/console/cost-analysis',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('成本定价'),
        description: t('配置计费倍率、模型价格与成本核算规则，修改前请谨慎确认。'),
        itemKey: 'costPricing',
        to: '/console/cost-pricing',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('对账管理'),
        description: t('按用户账户或密钥维度进行计费对账统计与明细导出。'),
        itemKey: 'reconciliation',
        to: '/console/reconciliation',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('商务合作'),
        description: t('查看商务合作申请，管理渠道合作关系。'),
        itemKey: 'businessCooperation',
        to: '/console/business',
      },
      {
        text: t('代理商管理'),
        description: t('管理代理商申请、返利配置与下级关系。'),
        itemKey: 'agentManagement',
        to: '/agents',
        className: enterpriseAccount ? '' : 'tableHiddle',
      },
      {
        text: t('系统设置'),
        description: t('站点级配置、登录安全、支付、邮件等全局设置，仅 root 可见。'),
        itemKey: 'setting',
        to: '/setting',
        className: rootAccount ? '' : 'tableHiddle',
      },
    ];

    // 根据配置过滤项目
    const filteredItems = items.filter((item) => {
      const configVisible = isModuleVisible('admin', item.itemKey);
      return configVisible;
    });

    return filteredItems;
  }, [enterpriseAccount, rootAccount, t, isModuleVisible]);

  const chatMenuItems = useMemo(() => [], []);


  const agentMenuItems = useMemo(() => {
    const items = [
      {
        text: t('AI视频助手'),
        itemKey: 'videoAssistant',
        to: '/video-assistant',
      },
      {
        text: t('文生图'),
        itemKey: 'agentsTextToImage',
        to: '/agents/text-to-image',
      },
      {
        text: t('文生视频'),
        itemKey: 'agentsTextToVideo',
        to: '/agents/text-to-video',
      },
      {
        text: t('P图修改'),
        itemKey: 'agentsImageEdit',
        to: '/agents/image-edit',
      },
      {
        text: t('AI 助手'),
        itemKey: 'agentsAssistant',
        to: '/agents/assistant',
      },
      {
        text: t('OpenMontage'),
        itemKey: 'agentsOpenMontage',
        to: '/agents/openmontage',
      },
    ];
    // 根据配置过滤项目
    const filteredItems = items.filter((item) => {
      const configVisible = isModuleVisible('chat', item.itemKey);
      return configVisible;
    });

    return filteredItems;
  }, [t, isModuleVisible]);


  const devServiceItems = useMemo(() => {
    const items = [

      {
        text: t('调用分析'),
        itemKey: 'devBilling',
        to: '/billing',
      },
    ];
    // filter by config
    const filteredItems = items.filter((item) => {
      const configVisible = isModuleVisible('console', item.itemKey);
      return configVisible;
    });

    return filteredItems;
  }, [t, isModuleVisible]);

  // 更新路由映射，添加聊天路由
  const updateRouterMapWithChats = (chats) => {
    const newRouterMap = { ...routerMap };

    if (Array.isArray(chats) && chats.length > 0) {
      for (let i = 0; i < chats.length; i++) {
        newRouterMap['chat' + i] = '/console/chat/' + i;
      }
    }

    setRouterMapState(newRouterMap);
    return newRouterMap;
  };

  // 加载聊天项
  useEffect(() => {
    let chats = localStorage.getItem('chats');
    if (chats) {
      try {
        chats = JSON.parse(chats);
        if (Array.isArray(chats)) {
          let chatItems = [];
          for (let i = 0; i < chats.length; i++) {
            let shouldSkip = false;
            let chat = {};
            for (let key in chats[i]) {
              let link = chats[i][key];
              if (typeof link !== 'string') continue; // 确保链接是字符串
              if (
                link.startsWith('fluent') ||
                link.startsWith('ccswitch') ||
                link.startsWith('deepchat')
              ) {
                shouldSkip = true;
                break;
              }
              chat.text = key;
              chat.itemKey = 'chat' + i;
              chat.to = '/console/chat/' + i;
            }
            if (shouldSkip || !chat.text) continue; // 避免推入空项
            chatItems.push(chat);
          }
          setChatItems(chatItems);
          updateRouterMapWithChats(chats);
        }
      } catch (e) {
        showError('聊天数据解析失败');
      }
    }
  }, []);

  // 根据当前路径设置选中的菜单项
  useEffect(() => {
    const currentPath = location.pathname;
    let matchingKey = Object.keys(routerMapState).find(
      (key) => routerMapState[key] === currentPath,
    );

    // 处理聊天路由
    if (!matchingKey && currentPath.startsWith('/console/chat/')) {
      const chatIndex = currentPath.split('/').pop();
      if (!isNaN(chatIndex)) {
        matchingKey = 'chat' + chatIndex;
      } else {
        matchingKey = 'chat';
      }
    }

    // 如果找到匹配的键，更新选中的键
    if (matchingKey) {
      setSelectedKeys([matchingKey]);
    }
  }, [location.pathname, routerMapState]);

  // 监控折叠状态变化以更新 body class
  useEffect(() => {
    if (collapsed) {
      document.body.classList.add('sidebar-collapsed');
    } else {
      document.body.classList.remove('sidebar-collapsed');
    }
  }, [collapsed]);

  // 选中高亮颜色（统一）
  const SELECTED_COLOR = 'var(--semi-color-primary)';

  // 渲染自定义菜单项
  const renderNavItem = (item) => {
    // 跳过隐藏的项目
    if (item.className === 'tableHiddle') return null;

    const isSelected = selectedKeys.includes(item.itemKey);
    const textColor = isSelected ? SELECTED_COLOR : 'inherit';

    return (
      <Nav.Item
        key={item.itemKey}
        itemKey={item.itemKey}
        text={
          item.description && !collapsed ? (
            <Tooltip content={item.description} position='right' showArrow>
              <span
                className='truncate font-medium text-sm'
                style={{ color: textColor }}
              >
                {item.text}
                
              </span>
            </Tooltip>
          ) : (
            <span
              className='truncate font-medium text-sm'
              style={{ color: textColor }}
            >
              {item.text}
            </span>
          )
        }
        icon={
          <div className='sidebar-icon-container flex-shrink-0'>
            {getLucideIcon(item.itemKey, isSelected)}
          </div>
        }
        className={item.className}
      />
    );
  };

  // 渲染子菜单项
  const renderSubItem = (item) => {
    if (item.items && item.items.length > 0) {
      const isSelected = selectedKeys.includes(item.itemKey);
      const textColor = isSelected ? SELECTED_COLOR : 'inherit';

      return (
        <Nav.Sub
          key={item.itemKey}
          itemKey={item.itemKey}
          text={
            <span
              className='truncate font-medium text-sm'
              style={{ color: textColor }}
            >
              {item.text}
            </span>
          }
          icon={
            <div className='sidebar-icon-container flex-shrink-0'>
              {getLucideIcon(item.itemKey, isSelected)}
            </div>
          }
        >
          {item.items.map((subItem) => {
            const isSubSelected = selectedKeys.includes(subItem.itemKey);
            const subTextColor = isSubSelected ? SELECTED_COLOR : 'inherit';

            return (
              <Nav.Item
                key={subItem.itemKey}
                itemKey={subItem.itemKey}
                text={
                  <span
                    className='truncate font-medium text-sm'
                    style={{ color: subTextColor }}
                  >
                    {subItem.text}
                  </span>
                }
              />
            );
          })}
        </Nav.Sub>
      );
    } else {
      return renderNavItem(item);
    }
  };

  return (
    <div
      className='sidebar-container'
      style={{
        width: 'var(--sidebar-current-width)',
      }}
    >
      <SkeletonWrapper
        loading={showSkeleton}
        type='sidebar'
        className=''
        collapsed={collapsed}
        showAdmin={enterpriseAccount}
      >
        <Nav
          className='sidebar-nav'
          defaultIsCollapsed={collapsed}
          isCollapsed={collapsed}
          onCollapseChange={toggleCollapsed}
          selectedKeys={selectedKeys}
          itemStyle='sidebar-nav-item'
          hoverStyle='sidebar-nav-item:hover'
          selectedStyle='sidebar-nav-item-selected'
          renderWrapper={({ itemElement, props }) => {
            return (
              <div
                style={{ textDecoration: 'none', cursor: 'pointer' }}
                onClick={onNavigate}
              >
                {itemElement}
              </div>
            );
          }}
          onSelect={(key) => {
            // 如果点击的是已经展开的子菜单的父项，则收起子菜单
            if (openedKeys.includes(key.itemKey)) {
              setOpenedKeys(openedKeys.filter((k) => k !== key.itemKey));
            }

            setSelectedKeys([key.itemKey]);

            // Navigate to the route using useNavigate
            const targetRoute = routerMapState[key.itemKey] || routerMap[key.itemKey];
            if (targetRoute) {
              navigate(targetRoute);
            }
          }}
          openKeys={openedKeys}
          onOpenChange={(data) => {
            setOpenedKeys(data.openKeys);
          }}
        >
          {/* 聊天与操练场菜单已屏蔽 */}

          {/* 智能体区域 */}
          {agentMenuItems.length > 0 && (
            <>
              <Divider className='sidebar-divider' />
              <div>
                {!collapsed && (
                  <div className='sidebar-group-label'>{t('智能体')}</div>
                )}
                {agentMenuItems.map((item) => renderNavItem(item))}
              </div>
            </>
          )}

          {/* 开发者服务区域 */}
          {devServiceItems.length > 0 && (
            <>
              <Divider className='sidebar-divider' />
              <div>
                {!collapsed && (
                  <div className='sidebar-group-label'>{t('开发者服务')}</div>
                )}
                {devServiceItems.map((item) => renderNavItem(item))}
              </div>
            </>
          )}

          {/* 控制台区域 */}
          {workspaceItems.length > 0 && (
            <>
              <Divider className='sidebar-divider' />
              <div>
                {!collapsed && (
                  <div className='sidebar-group-label'>{t('业务控制台')}</div>
                )}
                {workspaceItems.map((item) => renderNavItem(item))}
              </div>
            </>
          )}

          {/* 个人中心区域 */}
          {financeItems.length > 0 && (
            <>
              <Divider className='sidebar-divider' />
              <div>
                {!collapsed && (
                  <div className='sidebar-group-label'>{t('个人中心')}</div>
                )}
                {financeItems.map((item) => renderNavItem(item))}
              </div>
            </>
          )}

          {/* 管理员区域 - 只在管理员时显示且配置允许时显示 */}
          {enterpriseAccount && hasSectionVisibleModules('admin') && (
            <>
              <Divider className='sidebar-divider' />
              <div>
                {!collapsed && (
                  <div className='sidebar-group-label'>{t('企业管理')}</div>
                )}
                {adminItems.map((item) => renderNavItem(item))}
              </div>
            </>
          )}
        </Nav>
      </SkeletonWrapper>

      {/* 底部折叠按钮 */}
      <div className='sidebar-collapse-button'>
        <SkeletonWrapper
          loading={showSkeleton}
          type='button'
          width={collapsed ? 36 : 156}
          height={24}
          className='w-full'
        >
          <Button
            theme='outline'
            type='tertiary'
            size='small'
            icon={
              <ChevronLeft
                size={16}
                strokeWidth={2.5}
                color='var(--semi-color-text-2)'
                style={{
                  transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              />
            }
            onClick={toggleCollapsed}
            icononly={collapsed}
            style={
              collapsed
                ? { width: 36, height: 24, padding: 0 }
                : { padding: '4px 12px', width: '100%' }
            }
          >
            {!collapsed ? t('收起侧边栏') : null}
          </Button>
        </SkeletonWrapper>
      </div>
    </div>
  );
};

export default SiderBar;
