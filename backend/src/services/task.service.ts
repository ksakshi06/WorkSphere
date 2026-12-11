
import { TaskModel } from '../models/task.model';
import ProjectModel from '../models/project.model';
import MemberModel from '../models/member.model';
import { NotFoundException } from '../utils/appError';

import {
  createTaskSchema,
  updateTaskSchema,
} from '../validation/task.validation';

import { z } from 'zod';

// Types inferred directly from Zod validation schemas
type CreateTaskInput = z.infer<typeof createTaskSchema>;
type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

interface TaskFilters {
  projectId?: string;
  status?: string[];
  priority?: string[];
  assignedTo?: string[];
  dueDate?: string;
  keyword?: string;
}

interface Pagination {
  pageSize: number;
  pageNumber: number;
}

// CREATE TASK
export const createTaskService = async (
  workspaceId: string,
  projectId: string,
  userId: string,
  body: CreateTaskInput
) => {
  const project = await ProjectModel.findOne({
    _id: projectId,
    workspace: workspaceId,
  });

  if (!project) {
    throw new NotFoundException('Project not found');
  }

  // Validate assigned user only when an ID is provided
  if (body.assignedTo) {
    const member = await MemberModel.findOne({
      userId: body.assignedTo,
      workspaceId,
    });

    if (!member) {
      throw new NotFoundException(
        'Assigned user is not a member of this workspace'
      );
    }
  }

  const task = await TaskModel.create({
    ...body,
    project: projectId,
    workspace: workspaceId,
    createdBy: userId,
  });

  return { task };
};

// UPDATE TASK
export const updateTaskService = async (
  workspaceId: string,
  projectId: string,
  taskId: string,
  body: UpdateTaskInput
) => {
  const project = await ProjectModel.findOne({
    _id: projectId,
    workspace: workspaceId,
  });

  if (!project) {
    throw new NotFoundException('Project not found');
  }

  const task = await TaskModel.findOne({
    _id: taskId,
    workspace: workspaceId,
    project: projectId,
  });

  if (!task) {
    throw new NotFoundException('Task not found');
  }

  // Validate assigned user only when a non-null ID is provided
  if (body.assignedTo) {
    const member = await MemberModel.findOne({
      userId: body.assignedTo,
      workspaceId,
    });

    if (!member) {
      throw new NotFoundException(
        'Assigned user is not a member of this workspace'
      );
    }
  }

  const updatedTask = await TaskModel.findByIdAndUpdate(
    taskId,
    {
      $set: body,
    },
    {
      new: true,
      runValidators: true,
    }
  )
    .populate('assignedTo', 'name profilePicture')
    .populate('project', 'name');

  return { task: updatedTask };
};

// GET ALL TASKS WITH FILTERS AND PAGINATION
export const getAllTasksService = async (
  workspaceId: string,
  filters: TaskFilters,
  pagination: Pagination
) => {
  const pageSize = Math.max(
    1,
    Math.min(Number(pagination.pageSize) || 10, 100)
  );

  const pageNumber = Math.max(
    1,
    Number(pagination.pageNumber) || 1
  );

  const skip = (pageNumber - 1) * pageSize;

  const query: any = {
    workspace: workspaceId,
  };

  // Filter by project
  if (filters.projectId) {
    query.project = filters.projectId;
  }

  // Filter by status
  if (filters.status?.length) {
    query.status = {
      $in: filters.status,
    };
  }

  // Filter by priority
  if (filters.priority?.length) {
    query.priority = {
      $in: filters.priority,
    };
  }

  // Filter by assigned user
  if (filters.assignedTo?.length) {
    query.assignedTo = {
      $in: filters.assignedTo,
    };
  }

  // Search by task title
  if (filters.keyword?.trim()) {
    query.title = {
      $regex: filters.keyword.trim(),
      $options: 'i',
    };
  }

  // Filter by due date
  if (filters.dueDate) {
    const startDate = new Date(filters.dueDate);
    const endDate = new Date(filters.dueDate);

    if (!Number.isNaN(startDate.getTime())) {
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);

      query.dueDate = {
        $gte: startDate,
        $lte: endDate,
      };
    }
  }

  // Fetch tasks and total count simultaneously
  const [tasks, totalCount] = await Promise.all([
    TaskModel.find(query)
      .populate('assignedTo', 'name profilePicture')
      .populate('project', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize),

    TaskModel.countDocuments(query),
  ]);

  const totalPages = Math.ceil(totalCount / pageSize);

  return {
    tasks,
    pagination: {
      pageSize,
      pageNumber,
      totalCount,
      totalPages,
      skip,
    },
  };
};

// GET TASK BY ID
export const getTaskByIdService = async (
  workspaceId: string,
  projectId: string,
  taskId: string
) => {
  const task = await TaskModel.findOne({
    _id: taskId,
    workspace: workspaceId,
    project: projectId,
  })
    .populate('assignedTo', 'name profilePicture')
    .populate('project', 'name');

  if (!task) {
    throw new NotFoundException('Task not found');
  }

  return { task };
};

// DELETE TASK
export const deleteTaskByIdService = async (
  workspaceId: string,
  taskId: string
) => {
  const task = await TaskModel.findOneAndDelete({
    _id: taskId,
    workspace: workspaceId,
  });

  if (!task) {
    throw new NotFoundException('Task not found');
  }

  return { task };
};
