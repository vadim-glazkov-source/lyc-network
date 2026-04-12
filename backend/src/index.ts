import dotenv from "dotenv";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT) || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "super_secret_jwt_key";

app.use(cors());
app.use(express.json());

type JwtPayload = {
  userId: number;
  email: string;
  role: string;
};

type AuthRequest = Request & {
  user?: JwtPayload;
};

const authMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        message: "Токен не передан",
      });
    }

    const [type, token] = authHeader.split(" ");

    if (type !== "Bearer" || !token) {
      return res.status(401).json({
        message: "Неверный формат токена",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    req.user = decoded;

    next();
  } catch {
    return res.status(401).json({
      message: "Неверный или просроченный токен",
    });
  }
};

app.get("/", (_req, res) => {
  res.json({ message: "Backend is running" });
});

app.get("/test", (_req, res) => {
  res.json({ message: "test route works" });
});

app.get("/auth/test", (_req, res) => {
  res.json({ message: "auth test route works" });
});

app.post("/auth/register", async (req, res) => {
  try {
    const { email, password, firstName, lastName, role } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({
        message: "Email, password, firstName и lastName обязательны",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Пользователь с таким email уже существует",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        role:
          role === "TEACHER" || role === "ADMIN" || role === "STUDENT"
            ? role
            : "STUDENT",
        profile: {
          create: {},
        },
      },
      include: {
        profile: true,
      },
    });

    return res.status(201).json({
      message: "Пользователь успешно зарегистрирован",
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        profile: user.profile,
      },
    });
  } catch (error) {
    console.error("Register error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email и password обязательны",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { profile: true },
    });

    if (!user) {
      return res.status(401).json({
        message: "Неверный email или пароль",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Неверный email или пароль",
      });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      message: "Вход выполнен успешно",
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        profile: user.profile,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.get("/auth/me", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Пользователь не авторизован",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user) {
      return res.status(404).json({
        message: "Пользователь не найден",
      });
    }

    return res.status(200).json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        profile: user.profile,
      },
    });
  } catch (error) {
    console.error("Me error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.post("/groups", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { name, description } = req.body;
    const ownerId = req.user?.userId;

    if (!ownerId) {
      return res.status(401).json({
        message: "Пользователь не авторизован",
      });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Название группы обязательно",
      });
    }

    const group = await prisma.group.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        ownerId,
      },
    });

    return res.status(201).json({
      message: "Группа успешно создана",
      group,
    });
  } catch (error) {
    console.error("Create group error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.get("/groups", async (_req, res) => {
  try {
    const groups = await prisma.group.findMany({
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({ groups });
  } catch (error) {
    console.error("Get groups error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.get("/groups/:id", async (req, res) => {
  try {
    const groupId = Number(req.params.id);

    if (Number.isNaN(groupId)) {
      return res.status(400).json({
        message: "Некорректный id группы",
      });
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        posts: true,
      },
    });

    if (!group) {
      return res.status(404).json({
        message: "Группа не найдена",
      });
    }

    return res.status(200).json({ group });
  } catch (error) {
    console.error("Get group by id error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.patch("/groups/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const groupId = Number(req.params.id);
    const userId = req.user?.userId;
    const userRole = req.user?.role;
    const { name, description } = req.body;

    if (Number.isNaN(groupId)) {
      return res.status(400).json({
        message: "Некорректный id группы",
      });
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
    });

    if (!group) {
      return res.status(404).json({
        message: "Группа не найдена",
      });
    }

    if (group.ownerId !== userId && userRole !== "ADMIN") {
      return res.status(403).json({
        message: "Нет прав на редактирование группы",
      });
    }

    const updatedGroup = await prisma.group.update({
      where: { id: groupId },
      data: {
        name: name?.trim() || group.name,
        description:
          description !== undefined ? description?.trim() || null : group.description,
      },
    });

    return res.status(200).json({
      message: "Группа обновлена",
      group: updatedGroup,
    });
  } catch (error) {
    console.error("Update group error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.delete("/groups/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const groupId = Number(req.params.id);
    const userId = req.user?.userId;
    const userRole = req.user?.role;

    if (Number.isNaN(groupId)) {
      return res.status(400).json({
        message: "Некорректный id группы",
      });
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
    });

    if (!group) {
      return res.status(404).json({
        message: "Группа не найдена",
      });
    }

    if (group.ownerId !== userId && userRole !== "ADMIN") {
      return res.status(403).json({
        message: "Нет прав на удаление группы",
      });
    }

    await prisma.group.delete({
      where: { id: groupId },
    });

    return res.status(200).json({
      message: "Группа удалена",
    });
  } catch (error) {
    console.error("Delete group error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.post("/posts", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { title, content, groupId } = req.body;
    const authorId = req.user?.userId;

    if (!authorId) {
      return res.status(401).json({
        message: "Пользователь не авторизован",
      });
    }

    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({
        message: "Title и content обязательны",
      });
    }

    let parsedGroupId: number | null = null;

    if (groupId !== undefined && groupId !== null) {
      parsedGroupId = Number(groupId);

      if (Number.isNaN(parsedGroupId)) {
        return res.status(400).json({
          message: "Некорректный groupId",
        });
      }

      const group = await prisma.group.findUnique({
        where: { id: parsedGroupId },
      });

      if (!group) {
        return res.status(404).json({
          message: "Группа не найдена",
        });
      }
    }

    const post = await prisma.post.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        authorId,
        groupId: parsedGroupId,
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        group: true,
      },
    });

    return res.status(201).json({
      message: "Пост успешно создан",
      post,
    });
  } catch (error) {
    console.error("Create post error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.get("/posts", async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const skip = (page - 1) * limit;

    const where = search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { content: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              role: true,
            },
          },
          group: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.post.count({ where }),
    ]);

    return res.status(200).json({
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get posts error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.get("/posts/:id", async (req, res) => {
  try {
    const postId = Number(req.params.id);

    if (Number.isNaN(postId)) {
      return res.status(400).json({
        message: "Некорректный id поста",
      });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        group: true,
      },
    });

    if (!post) {
      return res.status(404).json({
        message: "Пост не найден",
      });
    }

    return res.status(200).json({ post });
  } catch (error) {
    console.error("Get post by id error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.patch("/posts/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const userId = req.user?.userId;
    const userRole = req.user?.role;
    const { title, content } = req.body;

    if (Number.isNaN(postId)) {
      return res.status(400).json({
        message: "Некорректный id поста",
      });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      return res.status(404).json({
        message: "Пост не найден",
      });
    }

    if (post.authorId !== userId && userRole !== "ADMIN") {
      return res.status(403).json({
        message: "Нет прав на редактирование поста",
      });
    }

    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: {
        title: title?.trim() || post.title,
        content: content?.trim() || post.content,
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        group: true,
      },
    });

    return res.status(200).json({
      message: "Пост обновлён",
      post: updatedPost,
    });
  } catch (error) {
    console.error("Update post error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.delete("/posts/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const userId = req.user?.userId;
    const userRole = req.user?.role;

    if (Number.isNaN(postId)) {
      return res.status(400).json({
        message: "Некорректный id поста",
      });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      return res.status(404).json({
        message: "Пост не найден",
      });
    }

    if (post.authorId !== userId && userRole !== "ADMIN") {
      return res.status(403).json({
        message: "Нет прав на удаление поста",
      });
    }

    await prisma.post.delete({
      where: { id: postId },
    });

    return res.status(200).json({
      message: "Пост удалён",
    });
  } catch (error) {
    console.error("Delete post error:", error);

    return res.status(500).json({
      message: "Внутренняя ошибка сервера",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});