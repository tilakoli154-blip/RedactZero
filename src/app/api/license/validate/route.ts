import { NextResponse } from "next/server";

const DEMO_KEYS = new Set(["REDACT-DEMO-PRO", "REDACT-DEMO-TEAM"]);

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { licenseKey?: string };
    const key = (body.licenseKey || "").trim();

    if (!key) {
      return NextResponse.json(
        { valid: false, error: "Please enter a license key." },
        { status: 400 }
      );
    }

    const storeId = process.env.LEMON_SQUEEZY_STORE_ID;

    // Local/demo evaluation key when Lemon Squeezy store is not configured yet
    if (DEMO_KEYS.has(key.toUpperCase()) && !storeId) {
      return NextResponse.json({
        valid: true,
        planName:
          key.toUpperCase() === "REDACT-DEMO-TEAM"
            ? "Team (Demo)"
            : "Pro (Demo)",
      });
    }

    // Production Lemon Squeezy License Validation API
    const lsResponse = await fetch(
      "https://api.lemonsqueezy.com/v1/licenses/validate",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ license_key: key }),
      }
    );

    const lsData = (await lsResponse.json()) as {
      valid?: boolean;
      error?: string;
      meta?: {
        store_id?: number;
        variant_name?: string;
        product_name?: string;
      };
    };

    if (!lsResponse.ok || !lsData.valid) {
      return NextResponse.json(
        {
          valid: false,
          error:
            lsData.error ||
            "Invalid or expired license key. (For local testing, use REDACT-DEMO-PRO.)",
        },
        { status: 400 }
      );
    }

    if (storeId && String(lsData.meta?.store_id || "") !== storeId) {
      return NextResponse.json(
        { valid: false, error: "License key does not belong to this store." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      valid: true,
      planName: lsData.meta?.variant_name || lsData.meta?.product_name || "Pro",
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Unable to validate license key right now." },
      { status: 500 }
    );
  }
}
