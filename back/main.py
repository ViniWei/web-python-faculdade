from flask import Flask, request, jsonify
import sqlite3
from flask_cors import CORS

app = Flask(__name__)
cors = CORS(app)


def get_db_connection():
    conn = sqlite3.connect('tasks_database.db')
    conn.row_factory = sqlite3.Row
    return conn


@app.route('/users', methods=['POST'])
def create_user():
    data = request.json
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'error': 'Email e password são obrigatórios'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            'INSERT INTO users (email, password) VALUES (?, ?)', (email, password))
        conn.commit()
        user_id = cursor.lastrowid
        conn.close()

        return jsonify({
            'message': 'Usuário criado com sucesso',
            'user': {'id': user_id, 'email': email}
        }), 201
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Email já existe'}), 400


@app.route('/users', methods=['GET'])
def get_all_users():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT id, email FROM users')
        users = cursor.fetchall()
        conn.close()

        users_list = [dict(user) for user in users]
        return jsonify(users_list), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/users/<int:user_id>', methods=['GET'])
def get_user(user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT id, email FROM users WHERE id = ?', (user_id,))
        user = cursor.fetchone()
        conn.close()

        if user:
            return jsonify(dict(user)), 200
        else:
            return jsonify({'error': 'Usuário não encontrado'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/users/<int:user_id>', methods=['PUT'])
def update_user(user_id):
    data = request.json
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'error': 'Email e password são obrigatórios'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            'UPDATE users SET email = ?, password = ? WHERE id = ?', (email, password, user_id))
        conn.commit()
        rows_affected = cursor.rowcount
        conn.close()

        if rows_affected > 0:
            return jsonify({
                'message': 'Usuário atualizado com sucesso',
                'user': {'id': user_id, 'email': email}
            }), 200
        else:
            return jsonify({'error': 'Usuário não encontrado'}), 404
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Email já existe'}), 400


@app.route('/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM users WHERE id = ?', (user_id,))
        conn.commit()
        rows_affected = cursor.rowcount
        conn.close()

        if rows_affected > 0:
            return jsonify({'message': 'Usuário deletado com sucesso'}), 200
        else:
            return jsonify({'error': 'Usuário não encontrado'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/tasks', methods=['POST'])
def create_task():
    data = request.json
    title = data.get('title')
    description = data.get('description', '')
    status = data.get('status', 'pending')
    user_id = data.get('user_id')

    if not title or not user_id:
        return jsonify({'error': 'Title e user_id são obrigatórios'}), 400

    if status not in ['pending', 'doing', 'done']:
        return jsonify({'error': 'Status deve ser pending, doing ou done'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute('SELECT id FROM users WHERE id = ?', (user_id,))
        if not cursor.fetchone():
            conn.close()
            return jsonify({'error': 'Usuário não encontrado'}), 404

        cursor.execute('''
            INSERT INTO tasks (title, description, status, user_id)
            VALUES (?, ?, ?, ?)
        ''', (title, description, status, user_id))

        conn.commit()
        task_id = cursor.lastrowid
        conn.close()

        return jsonify({
            'message': 'Task criada com sucesso',
            'task': {
                'id': task_id,
                'title': title,
                'description': description,
                'status': status,
                'user_id': user_id
            }
        }), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/tasks', methods=['GET'])
def get_all_tasks():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('''
            SELECT t.id, t.title, t.description, t.status, t.user_id, u.email as user_email
            FROM tasks t
            JOIN users u ON t.user_id = u.id
        ''')
        tasks = cursor.fetchall()
        conn.close()

        tasks_list = [dict(task) for task in tasks]
        return jsonify(tasks_list), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/tasks/<int:task_id>', methods=['GET'])
def get_task(task_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('''
            SELECT t.id, t.title, t.description, t.status, t.user_id, u.email as user_email
            FROM tasks t
            JOIN users u ON t.user_id = u.id
            WHERE t.id = ?
        ''', (task_id,))
        task = cursor.fetchone()
        conn.close()

        if task:
            return jsonify(dict(task)), 200
        else:
            return jsonify({'error': 'Task não encontrada'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/tasks/user/<int:user_id>', methods=['GET'])
def get_user_tasks(user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('''
            SELECT t.id, t.title, t.description, t.status, t.user_id, u.email as user_email
            FROM tasks t
            JOIN users u ON t.user_id = u.id
            WHERE t.user_id = ?
        ''', (user_id,))
        tasks = cursor.fetchall()
        conn.close()

        tasks_list = [dict(task) for task in tasks]
        return jsonify(tasks_list), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    data = request.json
    title = data.get('title')
    description = data.get('description')
    status = data.get('status')
    user_id = data.get('user_id')

    if status and status not in ['pending', 'doing', 'done']:
        return jsonify({'error': 'Status deve ser pending, doing ou done'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute('SELECT * FROM tasks WHERE id = ?', (task_id,))
        current_task = cursor.fetchone()

        if not current_task:
            conn.close()
            return jsonify({'error': 'Task não encontrada'}), 404

        update_fields = []
        update_values = []

        if title is not None:
            update_fields.append('title = ?')
            update_values.append(title)
        if description is not None:
            update_fields.append('description = ?')
            update_values.append(description)
        if status is not None:
            update_fields.append('status = ?')
            update_values.append(status)
        if user_id is not None:
            cursor.execute('SELECT id FROM users WHERE id = ?', (user_id,))
            if not cursor.fetchone():
                conn.close()
                return jsonify({'error': 'Usuário não encontrado'}), 404
            update_fields.append('user_id = ?')
            update_values.append(user_id)

        if update_fields:
            update_values.append(task_id)
            update_query = f'UPDATE tasks SET {
                ", ".join(update_fields)} WHERE id = ?'
            cursor.execute(update_query, update_values)
            conn.commit()

        conn.close()

        return jsonify({'message': 'Task atualizada com sucesso'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM tasks WHERE id = ?', (task_id,))
        conn.commit()
        rows_affected = cursor.rowcount
        conn.close()

        if rows_affected > 0:
            return jsonify({'message': 'Task deletada com sucesso'}), 200
        else:
            return jsonify({'error': 'Task não encontrada'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(debug=True)
