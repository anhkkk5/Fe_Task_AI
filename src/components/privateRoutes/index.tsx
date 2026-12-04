import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import { setAccessToken } from "../../utils/axios/request";
import { refreshToken, getMe } from "../../services/authServices";
import { checkLogin } from "../../store/slices/authSlice";

const PrivateRoutes = () => {
  const { isLogin, user } = useSelector((state: any) => state.auth);
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuth, setIsAuth] = useState(false);
  const [slowWakeHint, setSlowWakeHint] = useState(false);

  useEffect(() => {
    let active = true;
    const slowTimer = setTimeout(() => {
      if (active) setSlowWakeHint(true);
    }, 3000);

    const checkAuth = async () => {
      if (isLogin && user) {
        if (!active) return;
        setIsAuth(true);
        setIsLoading(false);
        return;
      }

      try {
        let userData: any = null;
        try {
          // 1. Verify session directly via HttpOnly cookie
          const userResponse = await getMe();
          userData = userResponse.user || userResponse;
          if (userResponse.accessToken) {
            setAccessToken(userResponse.accessToken);
          }
        } catch (err: any) {
          // 2. Chỉ gọi silent refresh nếu bị 401 (token hết hạn), không gọi dư khi mất mạng/timeout
          const status = err?.response?.status;
          if (status === 401) {
            try {
              const refreshRes = await refreshToken();
              if (refreshRes?.accessToken) {
                setAccessToken(refreshRes.accessToken);
              }
              const userResponse = await getMe();
              userData = userResponse.user || userResponse;
            } catch {
              userData = null;
            }
          }
        }

        if (!active) return;
        if (userData && (userData.id || userData._id || userData.email)) {
          dispatch(checkLogin({ status: true, user: userData }));
          setIsAuth(true);
        } else {
          setIsAuth(false);
        }
      } catch {
        if (active) setIsAuth(false);
      } finally {
        clearTimeout(slowTimer);
        if (active) setIsLoading(false);
      }
    };

    checkAuth();
    return () => {
      active = false;
      clearTimeout(slowTimer);
    };
  }, [dispatch, isLogin, user]);

  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 8,
          height: "100vh",
          color: "#475569",
          fontSize: 14,
        }}
      >
        <span>Đang tải...</span>
        {slowWakeHint && (
          <span style={{ fontSize: 12.5, color: "#94a3b8" }}>
            Máy chủ đang khởi động lại, vui lòng đợi vài giây...
          </span>
        )}
      </div>
    );
  }

  return isAuth ? <Outlet /> : <Navigate to="/login" replace />;
};

export default PrivateRoutes;
