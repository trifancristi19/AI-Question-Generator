"use client";

import React, { useState, useMemo } from "react";
import { Download, Edit, Save, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Question {
  id: string;
  category: string;
  question: string;
  required_documentation: string;
}

interface QuestionsPreviewProps {
  questions: Question[];
  onExport: (questions: Question[], format: string) => void;
  onClose: () => void;
}

export function QuestionsPreview({
  questions: initialQuestions,
  onExport,
  onClose,
}: QuestionsPreviewProps) {
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [newQuestionDialogOpen, setNewQuestionDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<string>("excel");
  const [newQuestion, setNewQuestion] = useState<Omit<Question, "id">>({
    category: "",
    question: "",
    required_documentation: "",
  });

  // Get unique categories from existing questions
  const categories = useMemo(() => {
    const uniqueCategories = new Set(questions.map(q => q.category));
    return Array.from(uniqueCategories).sort();
  }, [questions]);

  const handleEdit = (question: Question) => {
    setEditingQuestion({ ...question });
    setEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (editingQuestion) {
      setQuestions(
        questions.map((q) =>
          q.id === editingQuestion.id ? editingQuestion : q
        )
      );
      setEditDialogOpen(false);
      setEditingQuestion(null);
    }
  };

  const handleDelete = (id: string) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const handleAddNew = () => {
    setNewQuestionDialogOpen(true);
  };

  const handleSaveNew = () => {
    const newId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newQuestionWithId = { id: newId, ...newQuestion };

    // Find the position to insert the new question
    const insertIndex = questions.findIndex(q => q.category > newQuestion.category);
    const updatedQuestions = [...questions];
    
    if (insertIndex === -1) {
      // If no category is "greater", append to the end of the current category group
      const lastIndexOfCategory = [...questions].reverse().findIndex(q => q.category === newQuestion.category);
      if (lastIndexOfCategory === -1) {
        // Category doesn't exist yet, append to end
        updatedQuestions.push(newQuestionWithId);
      } else {
        // Insert after the last question of the same category
        updatedQuestions.splice(questions.length - lastIndexOfCategory, 0, newQuestionWithId);
      }
    } else {
      // Insert at the found position
      updatedQuestions.splice(insertIndex, 0, newQuestionWithId);
    }

    setQuestions(updatedQuestions);
    setNewQuestionDialogOpen(false);
    setNewQuestion({
      category: "",
      question: "",
      required_documentation: "",
    });
  };

  const handleExport = () => {
    // Sort questions by category and maintain original order within each category
    const sortedQuestions = [...questions].sort((a, b) => {
      // First sort by category
      const categoryCompare = a.category.localeCompare(b.category);
      if (categoryCompare !== 0) return categoryCompare;
      
      // If same category, maintain original order by using the index in the original category group
      const aIndex = questionsByCategory[a.category].findIndex(q => q.id === a.id);
      const bIndex = questionsByCategory[b.category].findIndex(q => q.id === b.id);
      return aIndex - bIndex;
    });

    onExport(sortedQuestions, exportFormat);
  };

  // Group questions by category for better organization
  const questionsByCategory: Record<string, Question[]> = {};
  questions.forEach((question) => {
    if (!questionsByCategory[question.category]) {
      questionsByCategory[question.category] = [];
    }
    questionsByCategory[question.category].push(question);
  });

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-bold">Generated Questions</h2>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Select value={exportFormat} onValueChange={setExportFormat}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Export Format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="excel">Excel (.xlsx)</SelectItem>
                <SelectItem value="word">Word (.docx)</SelectItem>
                <SelectItem value="pdf">PDF (.pdf)</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleExport} className="flex items-center space-x-2">
              <Download className="h-4 w-4" />
              <span>Export</span>
            </Button>
          </div>
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
        </div>
      </div>

      <div className="mb-4 flex justify-end">
        <Button
          onClick={() => setNewQuestionDialogOpen(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Question</span>
        </Button>
      </div>

      <div className="space-y-6">
        {Object.keys(questionsByCategory).map((category) => (
          <div key={category} className="space-y-2">
            <h3 className="text-xl font-semibold">{category}</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">Question</TableHead>
                  <TableHead className="w-[40%]">
                    Required Documentation
                  </TableHead>
                  <TableHead className="w-[20%] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {questionsByCategory[category].map((question) => (
                  <TableRow key={question.id}>
                    <TableCell className="align-top">
                      {question.question}
                    </TableCell>
                    <TableCell className="align-top">
                      {question.required_documentation}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(question)}
                        >
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(question.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ))}
      </div>

      {/* Edit Question Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Question</DialogTitle>
            <DialogDescription>
              Make changes to the question and required documentation.
            </DialogDescription>
          </DialogHeader>
          {editingQuestion && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <Select 
                  value={editingQuestion.category} 
                  onValueChange={(value) => setEditingQuestion({
                    ...editingQuestion,
                    category: value,
                  })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Question</label>
                <Textarea
                  value={editingQuestion.question}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      question: e.target.value,
                    })
                  }
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Required Documentation
                </label>
                <Textarea
                  value={editingQuestion.required_documentation}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      required_documentation: e.target.value,
                    })
                  }
                  rows={3}
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={handleSaveEdit}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add New Question Dialog */}
      <Dialog
        open={newQuestionDialogOpen}
        onOpenChange={setNewQuestionDialogOpen}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Question</DialogTitle>
            <DialogDescription>
              Create a new question and required documentation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <Select 
                value={newQuestion.category} 
                onValueChange={(value) => setNewQuestion({
                  ...newQuestion,
                  category: value,
                })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Question</label>
              <Textarea
                value={newQuestion.question}
                onChange={(e) =>
                  setNewQuestion({
                    ...newQuestion,
                    question: e.target.value,
                  })
                }
                placeholder="Enter question"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Required Documentation
              </label>
              <Textarea
                value={newQuestion.required_documentation}
                onChange={(e) =>
                  setNewQuestion({
                    ...newQuestion,
                    required_documentation: e.target.value,
                  })
                }
                placeholder="Enter required documentation"
                rows={3}
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSaveNew}>
                <Plus className="h-4 w-4 mr-2" />
                Add Question
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
