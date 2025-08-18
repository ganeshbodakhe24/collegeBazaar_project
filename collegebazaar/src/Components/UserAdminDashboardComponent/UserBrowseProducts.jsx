import React from "react"
import API from "../API";
import { useQuery } from "@tanstack/react-query";

import UserSideBar from "./UserSideBar";
import UserSideBarSpace from "./UserSideBarSpace";
import Nav from "../BasicComponents/Nav";

import Loading from "../Loading";
import MsgPopUp from "../MsgPopUp";
import Pagination from "../pagination";

const fetchDashboardData = async () => {
  const response = await API.get("user/profile"); // protected endpoint
  return response.data;
};

export default  function UserBrowseProducts(){
    const { data:userData, isLoading:userLoading, isError:userError, error:userErrorMsg} = useQuery({
    queryKey: ["userProfile"], // unique key
    queryFn: fetchDashboardData,
    retry: false, // optional: don’t retry if token is invalid
  });

//   const { 
//   data: browseProductsData, 
//   isLoading: browseProductsLoading, 
//   isError: browseProductsError 
// } = useQuery({
//   queryKey: ["browseProducts"], // unique key for browsing products
//   queryFn: fetchBrowseProducts,  // function fetching other users' products
//   retry: false,
// });


  if (userLoading) { return <Loading></Loading> }
  if (userError) return <MsgPopUp message={userErrorMsg.message || "Error"} msgType="error" />;
return(
    <>
      <UserSideBar userImg={userData.profile_photo || "img"} userName={userData.full_name || "img"}  ></UserSideBar>
    <Nav></Nav>
    <UserSideBarSpace></UserSideBarSpace>
    
     
    </>
)
}