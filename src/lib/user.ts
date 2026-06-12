/**
 * 用户相关数据查询工具
 *
 * 从本地 API 获取用户画像、统计数据、头像上传等。
 */

import type { UserProfile } from "@/types/config";

/** 获取用户画像 + 统计数据 */
export async function fetchUserProfile(): Promise<UserProfile | null> {
  try {
    const res = await fetch("/api/user/profile");
    if (!res.ok) return null;
    return (await res.json()) as UserProfile;
  } catch (err) {
    console.error("[fetchUserProfile] 获取画像失败:", err);
    return null;
  }
}

/** 更新用户头像 URL */
export async function updateAvatarUrl(avatarUrl: string): Promise<boolean> {
  try {
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatar_url: avatarUrl }),
    });
    if (!res.ok) {
      const data = await res.json();
      console.error("[updateAvatarUrl] 更新失败:", data.error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[updateAvatarUrl] 网络错误:", err);
    return false;
  }
}

/**
 * 上传头像到本地 /public/uploads/avatars/
 * 返回公开 URL，失败返回 null
 */
export async function uploadAvatar(file: File): Promise<string | null> {
  try {
    // 客户端校验
    if (
      !["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"].includes(
        file.type
      )
    ) {
      console.error("[uploadAvatar] 不支持的文件格式:", file.type);
      return null;
    }
    if (file.size > 5 * 1024 * 1024) {
      console.error("[uploadAvatar] 文件过大:", file.size);
      return null;
    }

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/user/avatar", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      const data = await res.json();
      console.error("[uploadAvatar] 上传失败:", data.error);
      return null;
    }

    const data = (await res.json()) as { avatar_url: string };
    return data.avatar_url;
  } catch (err) {
    console.error("[uploadAvatar] 网络错误:", err);
    return null;
  }
}

