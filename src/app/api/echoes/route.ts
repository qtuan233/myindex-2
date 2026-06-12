/**
 * /api/echoes —— 回声（评论）CRUD
 *
 * GET  ?image_id= 或 ?storage_path= → 获取回声列表（含点赞数 + 子回复）
 * POST → 创建新回声（需登录）
 */

import { NextRequest, NextResponse } from "next/server";
import { readJSON, writeJSON } from "@/lib/storage";
import { verifyAuth } from "@/lib/auth-local";
import { nextId } from "@/lib/id-generator";
import type { Echo, EchoLike } from "@/types/config";

/* ---- 内部类型 ---- */

interface EchoRecord {
  id: number;
  image_id: number | null;
  storage_path: string | null;
  visitor_name: string;
  content: string;
  user_id: string;
  parent_id: number | null;
  created_at: string;
}

interface UserRecord {
  id: string;
  email: string;
  username: string;
  avatar_url: string | null;
  created_at: string;
}

/* ---- GET 获取回声列表 ---- */

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams.get("storage_path");
    const imageIdStr = request.nextUrl.searchParams.get("image_id");

    const [echoes, likes, users] = await Promise.all([
      readJSON<EchoRecord[]>("echoes.json"),
      readJSON<EchoLike[]>("echo_likes.json"),
      readJSON<UserRecord[]>("users.json"),
    ]);

    // 可选认证：用于判断当前用户是否已点赞
    let currentUserId: string | null = null;
    try {
      const auth = await verifyAuth();
      if (auth) currentUserId = auth.userId;
    } catch {
      // 用户未登录或 token 无效，不影响公开访问
    }

    // 筛选目标回声
    let targetEchoes: EchoRecord[];
    if (imageIdStr) {
      const imageId = parseInt(imageIdStr, 10);
      targetEchoes = echoes.filter(
        (e) => e.image_id === imageId && e.parent_id === null
      );
    } else if (sp) {
      targetEchoes = echoes.filter(
        (e) => e.storage_path === sp && e.parent_id === null
      );
    } else {
      targetEchoes = echoes.filter((e) => e.parent_id === null);
    }

    // 按创建时间倒序
    targetEchoes.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // 组装结果：合并点赞数 + 用户头像
    const result: Echo[] = targetEchoes.map((echo) => {
      const echoLikes = likes.filter((l) => l.echo_id === echo.id);
      const user = users.find((u) => u.id === echo.user_id);

      // 获取子回复
      const childEchoes = echoes
        .filter((e) => e.parent_id === echo.id)
        .sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );

      const replies: Echo[] = childEchoes.map((child) => {
        const childLikes = likes.filter((l) => l.echo_id === child.id);
        const childUser = users.find((u) => u.id === child.user_id);
        return {
          id: child.id,
          image_id: child.image_id,
          storage_path: child.storage_path,
          visitor_name: child.visitor_name,
          content: child.content,
          user_id: child.user_id,
          parent_id: child.parent_id,
          created_at: child.created_at,
          like_count: childLikes.length,
          liked_by_user: currentUserId
            ? childLikes.some((l) => l.user_id === currentUserId)
            : false,
          avatar_url: childUser?.avatar_url ?? null,
        };
      });

      return {
        id: echo.id,
        image_id: echo.image_id,
        storage_path: echo.storage_path,
        visitor_name: echo.visitor_name,
        content: echo.content,
        user_id: echo.user_id,
        parent_id: echo.parent_id,
        created_at: echo.created_at,
        like_count: echoLikes.length,
        liked_by_user: currentUserId
          ? echoLikes.some((l) => l.user_id === currentUserId)
          : false,
        avatar_url: user?.avatar_url ?? null,
        replies,
      };
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[echoes GET] 错误:", err);
    return NextResponse.json({ error: "获取回声失败" }, { status: 500 });
  }
}

/* ---- POST 创建回声 ---- */

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = (await request.json()) as {
      image_id?: number | null;
      storage_path?: string | null;
      content?: string;
      parent_id?: number | null;
    };

    if (!body.content || body.content.trim().length === 0) {
      return NextResponse.json({ error: "内容不能为空" }, { status: 400 });
    }

    // 获取用户名
    const users = await readJSON<UserRecord[]>("users.json");
    const user = users.find((u) => u.id === auth.userId);
    const visitorName = user?.username || "成员";

    const echoes = await readJSON<EchoRecord[]>("echoes.json");

    const newEcho: EchoRecord = {
      id: nextId(echoes),
      image_id: body.image_id ?? null,
      storage_path: body.storage_path ?? null,
      visitor_name: visitorName,
      content: body.content.trim().slice(0, 500),
      user_id: auth.userId,
      parent_id: body.parent_id ?? null,
      created_at: new Date().toISOString(),
    };

    echoes.push(newEcho);
    await writeJSON("echoes.json", echoes);

    return NextResponse.json(newEcho, { status: 201 });
  } catch (err) {
    console.error("[echoes POST] 错误:", err);
    return NextResponse.json({ error: "创建回声失败" }, { status: 500 });
  }
}
