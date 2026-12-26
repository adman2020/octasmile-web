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

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Typography, Tag } from '@douyinfe/semi-ui';
import SkeletonWrapper from '../components/SkeletonWrapper';

/* 品牌字标（横版太阳 + OctaSmile），放在 public/ 下 */
const BRAND_LOGO = '/octasmile-logo-trim.png';
const BRAND_LOGO_FALLBACK = '/logo.png';

const HeaderLogo = ({
  isMobile,
  isConsoleRoute,
  logo,
  logoLoaded,
  isLoading,
  systemName,
  isSelfUseMode,
  isDemoSiteMode,
  t,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (isMobile && isConsoleRoute) {
    return null;
  }

  /* 优先用后台配置的 logo（非空且非默认占位），否则用品牌字标 */
  const configuredLogo =
    logo && typeof logo === 'string' && logo !== '/logo.png' && logo !== BRAND_LOGO
      ? logo
      : '';
  const src = imgFailed ? BRAND_LOGO_FALLBACK : configuredLogo || BRAND_LOGO;

  return (
    <Link to='/' className='group flex items-center gap-2'>
      <div className='flex items-center gap-2'>
        <div className='flex items-center gap-2'>
          <SkeletonWrapper
            loading={isLoading}
            type='title'
            width={120}
            height={24}
          >
            {imgFailed ? (
              <Typography.Title
                heading={4}
                className='!text-lg !font-semibold !mb-0'
              >
                {systemName}
              </Typography.Title>
            ) : (
              <img
                src={src}
                alt={systemName || 'OctaSmile'}
                onError={() => setImgFailed(true)}
                style={{
                  height: isMobile ? 30 : 40,
                  width: 'auto',
                  display: 'block',
                  maxWidth: isMobile ? 150 : 200,
                  objectFit: 'contain',
                }}
              />
            )}
          </SkeletonWrapper>
          {(isSelfUseMode || isDemoSiteMode) && !isLoading && (
            <Tag
              color={isSelfUseMode ? 'purple' : 'blue'}
              className='text-xs px-1.5 py-0.5 rounded whitespace-nowrap shadow-sm'
              size='small'
              shape='circle'
            >
              {isSelfUseMode ? t('自用模式') : t('演示站点')}
            </Tag>
          )}
        </div>
      </div>
    </Link>
  );
};

export default HeaderLogo;
