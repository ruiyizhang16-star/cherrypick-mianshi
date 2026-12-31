import { WorkerEntrypoint } from "cloudflare:workers";

const GX_PRODUCT = "DIRECT_84e2ea7c4dd0384a9ebb65bdd79be17b";
const GX_CALLBACK = "https://guanxiang.cherrypick.cc/?paid=1";

function gxPayEnv(env, product) {
  if (product !== GX_PRODUCT || !nowpayCredentials(env)) throw new Error("观象支付配置未就绪");
}

function gxBuyer(userId) {
  if (typeof userId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(userId)) throw new Error("观象账号标识无效");
  return userId;
}

// Bind only this entrypoint from guanxiang. The public HTTP router cannot call it.
export class GuanxiangPayments extends WorkerEntrypoint {
  async product(product) {
    gxPayEnv(this.env, product);
    const r = await nowpayApi(this.env, "charge.query", { out_product_id: GX_PRODUCT }, Date.now());
    return {
      capability_status: r.capability_status,
      billing_mode: r.billing_mode,
      charging_options: (r.charging_options || []).map(({ duration_period, display_name, price, sku_id }) =>
        ({ duration_period, display_name, price, sku_id })),
    };
  }

  async checkout(product, userId, id, sku) {
    gxPayEnv(this.env, product);
    const buyer = gxBuyer(userId);
    if (typeof id !== "string" || !/^gx[a-f0-9]{24}$/.test(id) ||
        typeof sku !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(sku)) throw new Error("观象订单参数无效");
    const biz = { out_product_id: GX_PRODUCT, external_buyer_id: buyer, sku_id: sku, out_request_no: id, callback_url: GX_CALLBACK };
    for (let attempt = 0; ; attempt++) {
      try {
        const { url, qr } = nowpayPurchaseLinks(await nowpayApi(this.env, "purchase.create", biz, Date.now()));
        return { purchase_url: url, purchase_qr_code: qr };
      } catch (e) {
        // Re-use the provider request ID if the gateway has not returned a usable result yet.
        if (attempt >= 2 || e.message !== "即刻收暂时不可用，请稍后重试") throw e;
        await new Promise(resolve => setTimeout(resolve, 800));
      }
    }
  }

  async entitlement(product, userId) {
    gxPayEnv(this.env, product);
    const r = await nowpayApi(this.env, "purchase.consult", {
      out_product_id: GX_PRODUCT, external_buyer_id: gxBuyer(userId),
    }, Date.now());
    return { decision: r.decision, valid_from: r.valid_from, valid_until: r.valid_until };
  }
}
