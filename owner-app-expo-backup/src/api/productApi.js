import { apiRequest } from "./api";
export const getProducts = ({q="",categoryId=""}={}) => {
  const p = new URLSearchParams({page:"0",size:"100"});
  if(q) p.set("q",q); if(categoryId) p.set("categoryId",categoryId);
  return apiRequest(`/api/products?${p}`);
};
export const getCategories = () => apiRequest("/api/categories");
export const createProduct = body => apiRequest("/api/products",{method:"POST",body:JSON.stringify(body)});
export const updateProduct = (id,body) => apiRequest(`/api/products/${id}`,{method:"PUT",body:JSON.stringify(body)});
export const deleteProduct = id => apiRequest(`/api/products/${id}`,{method:"DELETE"});
