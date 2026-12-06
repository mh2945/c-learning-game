export interface ContentIssue {
  level: 'error' | 'warning';
  where: string;
  message: string;
}
