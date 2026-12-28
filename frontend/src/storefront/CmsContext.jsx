import { createContext, useContext } from "react";
import { blogs, categories, products } from "../data.js";

export const CmsContext = createContext({
  products, categories, blogs, config: {}, loading: true,
});

export const useCmsData = () => useContext(CmsContext);