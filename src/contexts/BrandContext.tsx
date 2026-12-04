import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getSiteLogo } from "../services/adminServices";

const STORAGE_KEY = "taskmind_site_logo";
const DEFAULT_LOGO = "/logo.svg";

interface BrandContextValue {
  logoUrl: string;
  isCustom: boolean;
  updatedAt: string | null;
  refreshBrandLogo: () => Promise<void>;
  setBrandLogo: (
    logoUrl: string,
    isCustom: boolean,
    updatedAt?: string | null,
  ) => void;
}

const BrandContext = createContext<BrandContextValue>({
  logoUrl: DEFAULT_LOGO,
  isCustom: false,
  updatedAt: null,
  refreshBrandLogo: async () => {},
  setBrandLogo: () => {},
});

const readCachedLogo = (): { logoUrl: string; isCustom: boolean } => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw && (raw.startsWith("http://") || raw.startsWith("https://"))) {
      return { logoUrl: raw, isCustom: true };
    }
  } catch {
    // Ignore storage restriction
  }
  return { logoUrl: DEFAULT_LOGO, isCustom: false };
};

const syncFavicon = (url: string) => {
  try {
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = url || DEFAULT_LOGO;
    if (url.endsWith(".svg")) {
      link.type = "image/svg+xml";
    } else {
      link.removeAttribute("type");
    }
  } catch {
    // Ignore DOM errors in test environments
  }
};

export const BrandProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const initial = useMemo(() => readCachedLogo(), []);
  const [logoUrl, setLogoUrl] = useState<string>(initial.logoUrl);
  const [isCustom, setIsCustom] = useState<boolean>(initial.isCustom);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const applyLogo = useCallback(
    (nextUrl: string, custom: boolean, nextUpdatedAt?: string | null) => {
      const safeUrl = nextUrl?.trim() || DEFAULT_LOGO;
      const effectiveCustom = Boolean(custom && safeUrl !== DEFAULT_LOGO);
      setLogoUrl(safeUrl);
      setIsCustom(effectiveCustom);
      if (nextUpdatedAt !== undefined) {
        setUpdatedAt(nextUpdatedAt);
      }
      syncFavicon(safeUrl);
      try {
        if (effectiveCustom) {
          localStorage.setItem(STORAGE_KEY, safeUrl);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Ignore storage error
      }
    },
    [],
  );

  const refreshBrandLogo = useCallback(async () => {
    try {
      const res = await getSiteLogo();
      if (res?.logoUrl) {
        applyLogo(res.logoUrl, Boolean(res.isCustom), res.updatedAt ?? null);
      }
    } catch {
      // Giữ logo đang hiển thị nếu backend đang khởi động
    }
  }, [applyLogo]);

  useEffect(() => {
    syncFavicon(logoUrl);
  }, [logoUrl]);

  useEffect(() => {
    void refreshBrandLogo();
  }, [refreshBrandLogo]);

  const value = useMemo<BrandContextValue>(
    () => ({
      logoUrl,
      isCustom,
      updatedAt,
      refreshBrandLogo,
      setBrandLogo: applyLogo,
    }),
    [logoUrl, isCustom, updatedAt, refreshBrandLogo, applyLogo],
  );

  return (
    <BrandContext.Provider value={value}>{children}</BrandContext.Provider>
  );
};

export const useBrand = (): BrandContextValue => useContext(BrandContext);
