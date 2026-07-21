import axiosClient from "./axiosClient";
import type { User } from "../types";

export interface LoginResponse {
  token: string;
  user: User;
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const { data } = await axiosClient.post<LoginResponse>("/auth/login", { username, password });
  return data;
}

export async function fetchMe(): Promise<User> {
  const { data } = await axiosClient.get<{ user: User }>("/auth/me");
  return data.user;
}
