import axiosClient from "./axiosClient";

export const getReminders = async (params = {}) => {
  const response = await axiosClient.get("/reminders", { params });
  return response.data;
};

export const createReminder = async (data) => {
  const response = await axiosClient.post("/reminders", data);
  return response.data;
};

export const updateReminder = async (id, data) => {
  const response = await axiosClient.put(`/reminders/${id}`, data);
  return response.data;
};

export const deleteReminder = async (id) => {
  const response = await axiosClient.delete(`/reminders/${id}`);
  return response.data;
};

export const testPushNotification = async () => {
  const response = await axiosClient.post("/reminders/test-push");
  return response.data;
};
