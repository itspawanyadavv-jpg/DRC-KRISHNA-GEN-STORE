import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "./api";
export async function uploadImage(uri) {
 const token=await AsyncStorage.getItem("token");
 const form=new FormData();
 form.append("file",{uri,name:`product-${Date.now()}.jpg`,type:"image/jpeg"});
 const res=await fetch(`${BASE_URL}/api/media/images`,{method:"POST",headers:{Authorization:`Bearer ${token}`},body:form});
 const data=await res.json().catch(()=>null); if(!res.ok) throw new Error(data?.message||`Upload failed: ${res.status}`); return data.url;
}
