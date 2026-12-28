import React, { useEffect, useState } from "react";
import { CmsContext } from "./CmsContext.jsx";
import { blogs, categories, products } from "../data.js";
import { fetchCmsData } from "../cmsApi.js";

export default function CmsProvider({ children }) {
  const [data, setData] = useState({
    products, categories, blogs, config: {}, loading: true,
  });

  useEffect(() => {
    let active = true;
    fetchCmsData()
      .then((next) => { if (active) setData({ ...next, loading: false }); })
      .catch(() => { if (active) setData((prev) => ({ ...prev, loading: false })); });
    return () => { active = false; };
  }, []);

  return <CmsContext.Provider value={data}>{children}</CmsContext.Provider>;
}