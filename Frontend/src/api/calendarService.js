import axiosClient from "./axiosClient";

export const getCalendarAuthUrl = async () => {
  const response = await axiosClient.get("/calendar/auth-url");
  return response.data;
};

export const getCalendarStatus = async () => {
  const response = await axiosClient.get("/calendar/status");
  return response.data;
};

export const getCalendarEvents = async (params = {}) => {
  const response = await axiosClient.get("/calendar/events", { params });
  return response.data;
};

export const createCalendarEvent = async (data) => {
  const response = await axiosClient.post("/calendar/events", data);
  return response.data;
};

export const updateCalendarEvent = async (id, data) => {
  const response = await axiosClient.put(`/calendar/events/${id}`, data);
  return response.data;
};

export const deleteCalendarEvent = async (id) => {
  const response = await axiosClient.delete(`/calendar/events/${id}`);
  return response.data;
};

export const disconnectCalendar = async () => {
  const response = await axiosClient.post("/calendar/disconnect");
  return response.data;
};
