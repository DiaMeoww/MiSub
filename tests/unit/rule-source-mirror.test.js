import { describe, it, expect } from 'vitest';
import {
    pinRemoteRuleUrl,
    GH_PROXY_BASE,
} from '../../functions/modules/subscription/builtin-rules-provider.js';

/**
 * 规则源下载链路解析测试。
 *
 * 背景：本仓库取消 PINNED_RULE_REVISIONS 强制锁版本，保留源链接原始分支/引用（如 master）。
 * - 默认（isChinaClient=false）：统一直连 GitHub 官方源（raw.githubusercontent.com），不走反代/CDN 缓存
 * - 国内/显式镜像（isChinaClient=true / mirror=true）：ACL4SSR 走 gh-proxy.org（jsDelivr 已封禁），
 *   其它仓库可重写为 jsDelivr 镜像（保留原始分支/引用并使用 @ 分隔符）
 */
describe('pinRemoteRuleUrl - 规则源下载链路解析', () => {
    it('ACL4SSR 链接在默认直连模式下保持 raw 直连并保留原始分支 master（不锁旧版本）', () => {
        const out = pinRemoteRuleUrl(
            'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/Providers/BanAD.yaml'
        );
        expect(out).toBe(
            'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/Providers/BanAD.yaml'
        );
        expect(out).not.toContain('jsdelivr');
    });

    it('ACL4SSR 链接在国内请求方走 gh-proxy.org 加速且保留原始分支 master', () => {
        const out = pinRemoteRuleUrl(
            'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/Providers/BanAD.yaml',
            { isChinaClient: true }
        );
        expect(out).toBe(
            `${GH_PROXY_BASE}https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/Providers/BanAD.yaml`
        );
    });

    it('sing-geosite / sing-geoip 默认保持 raw 直连，开启 mirror 时重写为 jsDelivr 并保留原始分支', () => {
        const directGeosite = pinRemoteRuleUrl(
            'https://raw.githubusercontent.com/SagerNet/sing-geosite/main/geosite-netflix.srs'
        );
        expect(directGeosite).toBe(
            'https://raw.githubusercontent.com/SagerNet/sing-geosite/main/geosite-netflix.srs'
        );

        const mirroredGeosite = pinRemoteRuleUrl(
            'https://raw.githubusercontent.com/SagerNet/sing-geosite/main/geosite-netflix.srs',
            { mirror: true }
        );
        expect(mirroredGeosite).toBe(
            'https://cdn.jsdelivr.net/gh/SagerNet/sing-geosite@main/geosite-netflix.srs'
        );

        const mirroredGeoip = pinRemoteRuleUrl(
            'https://raw.githubusercontent.com/SagerNet/sing-geoip/main/geoip-cn.srs',
            { isChinaClient: true }
        );
        expect(mirroredGeoip).toBe(
            'https://cdn.jsdelivr.net/gh/SagerNet/sing-geoip@main/geoip-cn.srs'
        );
    });

    it('blackmatrix7 默认保持 raw 直连与 master 分支，开启 mirror 时使用 jsDelivr @ 分隔符', () => {
        const direct = pinRemoteRuleUrl(
            'https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash/Claude/Claude.list'
        );
        expect(direct).toBe(
            'https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash/Claude/Claude.list'
        );

        const mirrored = pinRemoteRuleUrl(
            'https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash/Claude/Claude.list',
            { mirror: true }
        );
        expect(mirrored).toBe(
            'https://cdn.jsdelivr.net/gh/blackmatrix7/ios_rule_script@master/rule/Clash/Claude/Claude.list'
        );
    });

    it('mirror=false 时即使 isChinaClient=true 也保持 raw 域名且不锁版本', () => {
        const out = pinRemoteRuleUrl(
            'https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash/Claude/Claude.list',
            { isChinaClient: true, mirror: false }
        );
        expect(out).toBe(
            'https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash/Claude/Claude.list'
        );
        expect(out).not.toContain('jsdelivr');
    });

    it('未知仓库默认保持 raw 直连，开启 mirror 时重写为 jsDelivr', () => {
        const rawUrl = 'https://raw.githubusercontent.com/someone/somerepo/main/path/file.yaml';
        expect(pinRemoteRuleUrl(rawUrl)).toBe(rawUrl);
        expect(pinRemoteRuleUrl(rawUrl, { mirror: true })).toBe(
            'https://cdn.jsdelivr.net/gh/someone/somerepo@main/path/file.yaml'
        );
    });

    it('非 GitHub raw 的地址原样返回', () => {
        expect(pinRemoteRuleUrl('https://example.com/rules.yaml')).toBe(
            'https://example.com/rules.yaml'
        );
        expect(pinRemoteRuleUrl('')).toBe('');
        expect(pinRemoteRuleUrl(null)).toBe(null);
        expect(pinRemoteRuleUrl('not-a-url')).toBe('not-a-url');
    });
});
